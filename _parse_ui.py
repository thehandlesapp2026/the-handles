import re

import sys
path = sys.argv[1] if len(sys.argv) > 1 else r"d:\Raj\hinge\mobileapp\hingeapp\ui3.xml"
p = open(path, encoding="utf-8").read()
nodes = re.findall(r"<node [^>]*>", p)
for n in nodes:
    desc = re.search(r'content-desc="([^"]*)"', n)
    text = re.search(r'text="([^"]*)"', n)
    bounds = re.search(r'bounds="([^"]*)"', n)
    click = re.search(r'clickable="(true|false)"', n)
    cls = re.search(r'class="([^"]*)"', n)
    d = desc.group(1) if desc else ""
    t = text.group(1) if text else ""
    c = click.group(1) if click else "?"
    b = bounds.group(1) if bounds else ""
    k = cls.group(1).split(".")[-1] if cls else ""
    if d or t or c == "true":
        print(f"{c:5} {b:24} {d[:36]:20} {t[:28]:20} {k}")
