import json, sys, glob
want = sys.argv[1].split(",")
for f in sys.argv[2:]:
    d = json.load(open(f))
    for k in want:
        if k in d:
            e = d[k]
            print(k, "|", f.split("/")[-1], "|", e.get("author"), "|", e.get("license"), "|", e.get("source"), "|", e.get("original_author"), e.get("original_source"))
