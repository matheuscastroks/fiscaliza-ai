"""Gera a Figura 4 com os agregados da reexecução anual."""

import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location(
    "figuras_definitivas", ROOT.parent / "gerar-figuras-definitivas.py"
)
figuras = importlib.util.module_from_spec(spec)
spec.loader.exec_module(figuras)

figuras.PERIOD = (
    "Central 1746 / Data.Rio e SIURB/IPP · 21/09/2025 a 20/09/2026 · reexecução de 08/12/2026"
)
auditoria = json.loads((ROOT / "dados/auditoria-reexecutada.json").read_text(encoding="utf-8"))
malha = json.loads((ROOT.parent / "dados/limites-siurb.geojson").read_text(encoding="utf-8"))
figuras.map_by_neighborhood(auditoria["revisada"], malha, ROOT / "figuras")
