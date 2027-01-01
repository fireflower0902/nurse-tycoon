"""Bake Google Chirp MP3s ahead of release using a caller-supplied character limit."""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess
import tempfile
import threading
import time

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--project', required=True)
parser.add_argument('--max-chars', required=True, type=int,
                    help='Maximum attempted characters, including retries, in the named ledger.')
parser.add_argument('--ledger', required=True, type=Path)
parser.add_argument('--gcloud', default='gcloud')
parser.add_argument('--output', default='assets/voices', type=Path)
parser.add_argument('--seed', type=Path, help='Optional JSON mapping catalog keys to existing MP3 paths.')
args = parser.parse_args()
catalog = json.loads(subprocess.check_output(['node', 'scripts/voice-catalog.mjs', '--json']))
folder = args.output
folder.mkdir(parents=True, exist_ok=True)
ledger = args.ledger
with ledger.open('a+', encoding='utf-8') as log:
    # Prevent two render processes from drawing on the same limit.
    import fcntl
    fcntl.flock(log, fcntl.LOCK_EX | fcntl.LOCK_NB)
    log.seek(0)
    charged = sum(json.loads(line)['chars'] for line in log if line.strip())

    def save_clip(item, data):
        if len(data) < 256 or not (data.startswith(b'ID3') or
                                   (data[0] == 0xff and data[1] & 0xe0 == 0xe0)):
            raise ValueError('Google response does not contain a valid MP3 header.')
        target = folder / (item['id'] + '.mp3')
        partial = target.with_suffix('.tmp')
        partial.write_bytes(data)
        partial.replace(target)

    existing = json.loads(args.seed.read_text()) if args.seed else {}
    for item in catalog:
        if item['key'] in existing and not (folder / (item['id'] + '.mp3')).exists():
            save_clip(item, Path(existing[item['key']]).read_bytes())

    def save_manifest():
        manifest = {item['key']: item['id'] for item in catalog
                    if (folder / (item['id'] + '.mp3')).is_file()}
        target = folder / 'manifest.json'
        scratch = target.with_suffix('.tmp')
        scratch.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        scratch.replace(target)
        return len(manifest)

    todo = [item for item in catalog if not (folder / (item['id'] + '.mp3')).is_file()]
    print(f'{save_manifest()}/{len(catalog)} available. {len(todo)} remaining.', flush=True)
    required = sum(len(item['text']) for item in todo)
    if charged + required > args.max_chars:
        raise SystemExit(f'Need {required} more characters, cap leaves {args.max_chars - charged}.')
    if not todo:
        raise SystemExit(0)

    token = subprocess.check_output([args.gcloud, 'auth', 'application-default', 'print-access-token'],
                                    text=True).strip()
    headers = (f'Authorization: Bearer {token}\n'
               f'x-goog-user-project: {args.project}\nContent-Type: application/json; charset=utf-8\n')
    gate = threading.Lock()
    next_start = 0
    stop = threading.Event()

    def start_request(item):
        global charged, next_start
        with gate:
            if stop.is_set():
                raise RuntimeError('Generation stopped after a non-retryable error.')
            chars = len(item['text'])
            if charged + chars > args.max_chars:
                stop.set()
                raise RuntimeError('Character cap reached.')
            time.sleep(max(0, next_start - time.monotonic()))
            next_start = time.monotonic() + 0.35
            log.write(json.dumps({'id': item['id'], 'chars': chars, 'time': time.time()}) + '\n')
            log.flush()
            charged += chars

    def render(item):
        payload = {'input': {'text': item['text']},
                   'voice': {'languageCode': 'ko-KR', 'name': 'ko-KR-Chirp3-HD-' + item['voice']},
                   'audioConfig': {'audioEncoding': 'MP3'}}
        with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8') as request:
            json.dump(payload, request, ensure_ascii=False)
            request.flush()
            for attempt in range(3):
                start_request(item)
                result = subprocess.run(
                    ['curl', '--silent', '--show-error', '--max-time', '25', '--header', '@-',
                     '--data-binary', '@' + request.name, '--write-out', '\n%{http_code}',
                     'https://texttospeech.googleapis.com/v1/text:synthesize'],
                    input=headers, capture_output=True, text=True)
                body, _, status = result.stdout.rpartition('\n')
                if not result.returncode and status == '200':
                    try:
                        save_clip(item, base64.b64decode(json.loads(body)['audioContent'], validate=True))
                    except (KeyError, ValueError):
                        stop.set()
                        raise RuntimeError('Invalid audio response.') from None
                    return
                if result.returncode or status in ('429', '500', '502', '503', '504'):
                    if attempt < 2:
                        time.sleep((12 if status == '429' else 2) * (attempt + 1))
                        continue
                try:
                    message = json.loads(body).get('error', {}).get('status', 'unknown')
                except (ValueError, AttributeError):
                    message = 'unknown'
                stop.set()
                raise RuntimeError(f'Google request failed for {item["id"]} (HTTP {status}, {message}).')

    try:
        completed = 0
        with ThreadPoolExecutor(max_workers=6) as pool:
            futures = [pool.submit(render, todo[0])]
            futures[0].result()
            futures.extend(pool.submit(render, item) for item in todo[1:])
            for request in futures:
                request.result()
                completed += 1
                if completed == 1 or completed % 40 == 0:
                    print(f'{save_manifest()}/{len(catalog)} ready. Budget used by this ledger: {charged:,} characters.', flush=True)
    finally:
        print(f'{save_manifest()}/{len(catalog)} ready. Total attempted in ledger: {charged:,}/{args.max_chars:,}.', flush=True)
