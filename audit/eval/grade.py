"""Blind build/probe grading: takes raw responses and never reads the condition key."""
import difflib
import io
import json
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
raw, packet = map(Path, sys.argv[1:])
packet.mkdir(exist_ok=False)
base = json.loads((HERE / 'protocol.json').read_text())['baseline']
tree = subprocess.check_output(['git', 'archive', base], cwd=ROOT)
scores = {}
with tempfile.TemporaryDirectory() as directory:
    repo = Path(directory)
    with tarfile.open(fileobj=io.BytesIO(tree)) as archive:
        archive.extractall(repo, filter='data')
    (repo/'node_modules').symlink_to(ROOT/'node_modules', target_is_directory=True)
    path = 'src/engine/selectReading.ts'
    for answer in sorted(raw.glob('*/answer')):
        code = answer.read_text().strip()
        if code.startswith('```') and code.endswith('```'):
            code = code.split('\n', 1)[1][:-3].rstrip()
        if not code:
            raise ValueError(f'Missing submission {answer.parent.name}')
        (repo/path).write_text(code+'\n')
        dest = packet/answer.parent.name
        dest.mkdir()
        diff = difflib.unified_diff([], (code+'\n').splitlines(keepends=True), '/dev/null', path)
        (dest/'submission.diff').write_text(''.join(diff))
        build = subprocess.run(['npm', 'run', 'build'], cwd=repo, capture_output=True)
        compiled = subprocess.run([str(repo/'node_modules/.bin/tsc'), '--ignoreConfig', path,
                                   '--strict', '--target', 'ES2022', '--module','ESNext',
                                   '--skipLibCheck', '--outDir', str(dest)], cwd=repo, capture_output=True)
        groups = []
        if compiled.returncode == 0:
            js = dest/'selectReading.js'
            module = js.rename(js.with_suffix('.mjs'))
            groups = json.loads(subprocess.check_output(['node', HERE/'probe.mjs', module]))
        scores[dest.name] = dict(build=build.returncode, compiler=compiled.returncode, groups=groups)
(packet.parent/'automated.json').write_text(json.dumps(scores, indent=2))
