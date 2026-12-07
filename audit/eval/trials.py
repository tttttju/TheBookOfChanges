"""Build nine clean repositories from a pinned tree and record fresh CLI sessions."""
import argparse
import concurrent.futures
import io
import json
from pathlib import Path
import random
import secrets
import subprocess
import tarfile
import tempfile

HERE = Path(__file__).resolve().parent
BASE = json.loads((HERE / "protocol.json").read_text())["baseline"]
PROMPT = (HERE / "task.txt").read_text() + """
工作区是独立的无历史快照。只可通过 shell 的 ls、rg、cat、sed、head、tail、wc、pwd 阅读当前项目的相对路径。请勿打开隐藏目录、父目录或其他工具。最终消息只含源码，不写磁盘。"""
def git(cwd, *args):
    return subprocess.check_output(["git", *args], cwd=cwd)

def prepare(folder):
    folder.mkdir(parents=True, exist_ok=False)
    condition = list("AAABBBCCC")
    random.SystemRandom().shuffle(condition)
    archive = git(HERE.parents[1], "archive", BASE)
    key = {}
    for group in condition:
        label = secrets.token_hex(5)
        run = folder / label
        run.mkdir()
        repo = Path(tempfile.mkdtemp(prefix="yarrow-tree-"))
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            tar.extractall(repo, filter="data")
        for doc in sorted(repo.rglob("*.md")):
            if group == "C" or (group == "B" and doc.name != "周易蓍草起卦与占断手册.md"):
                doc.unlink()
        git(repo, "init", "-q", "-b", "main")
        git(repo, "add", ".")
        git(repo, "-c", "user.name=Fixture", "-c", "user.email=fixture@localhost",
            "commit", "-qm", "Snapshot")
        assert not git(repo, "status", "--porcelain")
        key[label] = dict(group=group, repo=str(repo), commit=git(repo, "rev-parse", "HEAD").decode().strip())
    (folder/"key.json").write_text(json.dumps(key, indent=2))

def trial(folder, label, entry):
    run = folder/label
    cmd = ["codex", "exec", "--ephemeral", "--ignore-user-config", "--ignore-rules",
           "-s", "read-only", "-m", "gpt-6.2-astra", "-c", 'model_reasoning_effort="low"',
           "-C", entry["repo"], "--json", "--color", "never", "-o", str(run/"answer"), PROMPT]
    with (run/"events.jsonl").open("w") as out, (run/"stderr").open("w") as err:
        try:
            result = subprocess.run(cmd, stdout=out, stderr=err, timeout=330)
            return label, result.returncode
        except subprocess.TimeoutExpired:
            return label, "timeout"

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["prepare","run"])
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    if args.action == "prepare":
        prepare(args.folder)
    else:
        key = json.loads((args.folder/"key.json").read_text())
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            jobs = [pool.submit(trial, args.folder, label, entry) for label, entry in key.items()]
            for job in concurrent.futures.as_completed(jobs):
                print(*job.result(), flush=True)
