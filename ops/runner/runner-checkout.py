#!/usr/bin/python3 -I
"""User data is a git ref argument. No shell, eval, repository URL or code execution from cloud-init."""
import json
import pathlib
import re
import subprocess


def checkout(ref, home=pathlib.Path('/home/runner')):
    if not isinstance(ref, str) or not re.fullmatch(r'refs/(heads/[A-Za-z0-9][A-Za-z0-9._/-]{0,199}|pull/[1-9][0-9]{0,6}/head)', ref):
        raise ValueError('invalid ref')
    subprocess.run(['git', 'check-ref-format', ref], check=True)
    repo = home / 'kiln'
    subprocess.run(['git', 'init', str(repo)], check=True)
    subprocess.run(['git', '-C', str(repo), 'fetch', '--depth=1', 'https://github.com/frostdev-ops/kiln', ref], check=True)
    subprocess.run(['git', '-C', str(repo), 'checkout', '--detach', 'FETCH_HEAD'], check=True)
    subprocess.run(['git', '-C', str(repo), 'submodule', 'update', '--init', '--recursive', '--depth=1'], check=True)


if __name__ == '__main__':
    checkout(json.loads(pathlib.Path('/home/runner/runner-request.json').read_text())['ref'])
