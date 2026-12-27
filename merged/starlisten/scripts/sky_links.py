"""Match radio pointings to nearby catalogue stars by explicit identifiers."""
import json


def shared_targets(nearby, data):
    catalogue = json.loads(nearby.read_text(encoding="utf-8"))["stars"]
    # Star Listen uses these two proper-name aliases for nearby HIP entries.
    # Do not assign AlphaCen to any one component of the system.
    aliases = {"HIP70890": "ProxCen", "HIP87937": "GJ699"}
    rows = json.loads((data / "targets.json").read_text(encoding="utf-8"))
    target = {row["name"]: row["obs"] for row in rows}
    if len(target) != len(rows):
        raise ValueError("Duplicate radio target")
    matches = {}
    for hyg, _, identifier, *_ in catalogue:
        code = identifier.replace(" ", "")
        label = code if code in target else aliases.get(code)
        if not label or label not in target:
            continue
        if label in matches:
            raise ValueError(f"Ambiguous star for {label}")
        distances = {obs[4] for obs in target[label] if obs[4] and obs[4] > 0}
        if len(distances) > 1:
            raise ValueError(f"Ambiguous radio distance for {label}")
        matches[label] = [hyg, next(iter(distances), None)]
    if not any(pc for _, pc in matches.values()):
        raise ValueError("No common stars with measured distances")
    return matches
