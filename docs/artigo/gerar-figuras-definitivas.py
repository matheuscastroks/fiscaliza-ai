"""Gera figuras da auditoria definitiva sem consultar a fonte novamente."""

import argparse
import json
import unicodedata
from collections import defaultdict
from pathlib import Path
from textwrap import fill

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import Normalize
from matplotlib.patches import Polygon
from matplotlib.ticker import FuncFormatter

PERIOD = "Central 1746 · 21/09/2025 a 20/09/2026 · auditoria definitiva"
SERIES = (
    ("Coordenadas publicáveis", "#11667e"),
    ("Válidas com localização ocultada", "#ac5e20"),
    ("Sem coordenadas válidas", "#d5dce2"),
)


def save(figure, name, output):
    figure.supxlabel(PERIOD, fontsize=9, color="#465463")
    for extension in ("png", "svg"):
        path = output / f"{name}.{extension}"
        figure.savefig(path, dpi=300, facecolor="white")
        if extension == "svg":
            lines = path.read_text(encoding="utf-8").splitlines()
            path.write_text("\n".join(line.rstrip() for line in lines) + "\n", encoding="utf-8")
    plt.close(figure)


def breakdown(rule):
    valid = rule["comCoordenadaValida"]
    public = rule["comCoordenadaPublicavel"]
    return public, valid - public, rule["total"] - valid


def number(value):
    return f"{value:,.0f}".replace(",", ".")


def bars(rows, title, name, output, annotate=False):
    figure, axis = plt.subplots(figsize=(10, 2.9 if annotate else 5.3), layout="constrained")
    labels, values = zip(*rows)
    left = [0] * len(labels)
    for (label, color), counts in zip(SERIES, zip(*values)):
        patches = axis.barh(labels, counts, left=left, color=color, label=label, height=0.62)
        if annotate:
            for patch, count in zip(patches, counts):
                if count >= 60_000:
                    axis.text(
                        patch.get_x() + count / 2, patch.get_y() + patch.get_height() / 2,
                        number(count), ha="center", va="center", fontsize=10,
                        color="white" if color == SERIES[0][1] else "#1b2733",
                    )
        left = [start + count for start, count in zip(left, counts)]
    axis.invert_yaxis()
    axis.set_title(title, loc="left", fontweight="bold", pad=12)
    axis.set_xlabel("Registros")
    axis.xaxis.set_major_formatter(FuncFormatter(lambda value, _: number(value)))
    axis.set_axisbelow(True)
    axis.grid(axis="x", alpha=0.24)
    axis.spines[["top", "right", "left"]].set_visible(False)
    axis.legend(loc="upper center", bbox_to_anchor=(0.5, -0.17), ncols=3, frameon=False)
    save(figure, name, output)


def key(label):
    return " ".join(unicodedata.normalize("NFC", label).casefold().split())


def map_by_neighborhood(rule, geometry, output):
    rows = {key(row["bairro"]): row for row in rule["porBairro"] if row["bairro"]}
    names = {key(feature["properties"]["nome"]) for feature in geometry["features"]}
    unmatched = sorted(row["bairro"] for name, row in rows.items() if name not in names)
    assert not unmatched, f"Bairros do inventário sem geometria: {unmatched}"
    figure, axis = plt.subplots(figsize=(9.5, 6.1), layout="constrained")
    palette = plt.colormaps["cividis"]
    scale = Normalize(0, 100)
    for feature in geometry["features"]:
        row = rows.get(key(feature["properties"]["nome"]))
        percentage = 100 * row["comCoordenadaValida"] / row["total"] if row else None
        color = "#e4e9ed" if percentage is None else palette(scale(percentage))
        shape = feature["geometry"]
        assert shape["type"] in ("Polygon", "MultiPolygon")
        polygons = [shape["coordinates"]] if shape["type"] == "Polygon" else shape["coordinates"]
        for outer, *_ in polygons:
            axis.add_patch(Polygon(outer, facecolor=color, edgecolor="white", linewidth=0.44))
    axis.autoscale()
    axis.set_aspect(1.085)
    axis.set_axis_off()
    axis.set_title("Disponibilidade de coordenadas válidas por bairro", loc="left", fontweight="bold")
    colorbar = figure.colorbar(plt.cm.ScalarMappable(norm=scale, cmap=palette), ax=axis, shrink=0.7)
    colorbar.set_label("Registros com coordenadas válidas (%)")
    figure.text(0.12, 0.074, "Proporção sobre os registros selecionados de cada bairro.", fontsize=9)
    save(figure, "coordenadas-por-bairro", output)
    print(f"Bairros com correspondência: {len(rows)} de {len(names)} no contorno.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("auditoria", type=Path)
    parser.add_argument("malha", type=Path)
    parser.add_argument("saida", type=Path)
    args = parser.parse_args()
    data = json.loads(args.auditoria.read_text(encoding="utf-8-sig"))
    geometry = json.loads(args.malha.read_text(encoding="utf-8-sig"))
    args.saida.mkdir(parents=True, exist_ok=True)
    revised = data["revisada"]
    by_type = defaultdict(lambda: [0, 0, 0])
    for service in revised["porServico"]:
        counts = breakdown(service)
        by_type[service["tipo"]] = [a + b for a, b in zip(by_type[service["tipo"]], counts)]
    ordered = sorted(by_type.items(), key=lambda row: sum(row[1]), reverse=True)
    top = [(fill(name, 30), counts) for name, counts in ordered[:7]]
    other = [sum(row[1][index] for row in ordered[7:]) for index in range(3)]
    assert [sum(row[1][index] for row in ordered) for index in range(3)] == list(breakdown(revised))
    bars(top + [("Demais tipos", other)], "Coordenadas nos tipos de serviço mais frequentes",
         "coordenadas-por-servico", args.saida)
    bars([("Regra anterior", breakdown(data["anterior"])), ("Regra revisada", breakdown(revised))],
         "Disponibilidade de coordenadas nas duas regras", "coordenadas-por-regra", args.saida, annotate=True)
    map_by_neighborhood(revised, geometry, args.saida)


if __name__ == "__main__":
    main()
