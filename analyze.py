#!/usr/bin/env python3
"""عرض الدايت (بالقيم المحسوبة) والتمارين في التيرمنال.

    python scripts/analyze.py [diet|workouts]
"""
import argparse, json, sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
if not (DATA / "diet.json").exists():          # النسخة المسطحة
    DATA = Path(__file__).resolve().parent


def load(name):
    with open(DATA / name, encoding="utf-8") as f:
        return json.load(f)


def show_diet():
    diet, foods = load("diet.json"), {f["id"]: f for f in load("foods.json")["foods"]}
    tot = dict(k=0, p=0, c=0, f=0)
    print(f"=== {diet['plan_name']} ===")
    for meal in diet["meals"]:
        m = dict(k=0, p=0, c=0, f=0)
        print(f"\n{meal['emoji']} {meal['name']}")
        for it in meal["items"]:
            fd, r = foods[it["food"]], it["grams"] / 100
            vals = {x: fd[x] * r for x in m}
            for x in m:
                m[x] += vals[x]
            print(f"  - {it['label']:<28} {vals['k']:>5.0f} سعرة | P {vals['p']:>5.1f} | C {vals['c']:>5.1f} | F {vals['f']:>5.1f}")
        print(f"  = الوجبة: {m['k']:.0f} سعرة | بروتين {m['p']:.0f} | كارب {m['c']:.0f} | دهون {m['f']:.0f}")
        for x in tot:
            tot[x] += m[x]
    print(f"\nالإجمالي: {tot['k']:.0f} سعرة | بروتين {tot['p']:.0f} جم | كارب {tot['c']:.0f} جم | دهون {tot['f']:.0f} جم")
    for a in diet["assumptions"]:
        print("  *", a)


def show_workouts():
    for day in load("workouts.json")["days"]:
        print(f"\n=== {day['name']} — {day.get('focus', '')} ===")
        for i, ex in enumerate(day["exercises"], 1):
            print(f"{i}. {ex['name']}  [{ex['sets']} × {ex['reps']}]")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("what", nargs="?", default="all", choices=["all", "diet", "workouts"])
    a = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if a.what in ("all", "diet"):
        show_diet()
    if a.what in ("all", "workouts"):
        show_workouts()
