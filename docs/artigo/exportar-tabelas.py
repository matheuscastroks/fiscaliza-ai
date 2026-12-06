"""Exporta o SQL e as distribuições do JSON de uma execução da auditoria."""

import argparse
import csv
import json
from pathlib import Path


def export_rows(path, category, prior, current, fields):
    with path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=("regra", *fields), lineterminator="\n")
        writer.writeheader()
        for name, dataset in (("comparador", prior), ("classificacao_do_estudo", current)):
            for record in dataset[category]:
                writer.writerow({"regra": name, **{key: record[key] for key in fields}})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("auditoria", type=Path)
    parser.add_argument("saida", type=Path)
    args = parser.parse_args()
    data = json.loads(args.auditoria.read_text(encoding="utf-8-sig"))
    args.saida.mkdir(parents=True, exist_ok=True)
    prior, current = data["anterior"], data["revisada"]
    measures = ("total", "comCoordenadaValida", "comCoordenadaPublicavel")
    export_rows(args.saida / "por-servico.csv", "porServico", prior, current,
                ("idTipo", "idSubtipo", "tipo", "subtipo", *measures))
    export_rows(args.saida / "por-bairro.csv", "porBairro", prior, current,
                ("bairro", *measures, "semCoordenadaValida", "semCoordenadaPublicavel"))
    (args.saida / "consulta-agregada.sql").write_text(data["consulta"]["sql"] + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
