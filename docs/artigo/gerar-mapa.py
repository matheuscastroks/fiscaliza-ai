"""Gera a Figura 4 com os dados agregados do recorte anual."""

import json
import unicodedata
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import Normalize
from matplotlib.patches import Polygon


ROOT = Path(__file__).resolve().parent
PERIOD = "21/09/2025 a 20/09/2026"


def save(figure, name, output):
    figure.supxlabel(PERIOD, fontsize=9, color="#465463")
    for extension in ("png", "svg"):
        path = output / f"{name}.{extension}"
        metadata = {"Date": None} if extension == "svg" else None
        figure.savefig(path, dpi=300, facecolor="white", metadata=metadata)
        if extension == "svg":
            lines = path.read_text(encoding="utf-8").splitlines()
            path.write_text("\n".join(line.rstrip() for line in lines) + "\n", encoding="utf-8")
    plt.close(figure)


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
    auditoria = json.loads((ROOT / "dados/agregados-anuais.json").read_text(encoding="utf-8"))
    malha = json.loads((ROOT / "dados/limites-siurb.geojson").read_text(encoding="utf-8"))
    map_by_neighborhood(auditoria["criterioPorFinalidade"], malha, ROOT / "figuras")


if __name__ == "__main__":
    main()
