"""Reproduz os gráficos da auditoria anual de zeladoria do Fiscaliza Aí."""

import argparse
import json
from operator import itemgetter
from pathlib import Path

import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter, MaxNLocator


def numero_pt(valor):
    return f'{valor:,.0f}'.replace(',', '.')


def barras(linhas, titulo, caminho):
    nomes, totais = zip(*linhas)
    figura, eixos = plt.subplots(figsize=(8.1, 4.25), layout='constrained')
    cores = ['#6B7781' if nome == 'Demais serviços' else '#16576C' for nome in nomes]
    barras = eixos.barh(nomes, totais, color=cores, height=0.60, zorder=3)
    eixos.invert_yaxis()
    eixos.bar_label(barras, labels=[numero_pt(total) for total in totais], padding=5, fontsize=10)
    eixos.set_xlim(0, max(totais) * 1.32)
    eixos.xaxis.set_major_locator(MaxNLocator(nbins=5))
    eixos.xaxis.set_major_formatter(FuncFormatter(lambda valor, _: numero_pt(valor)))
    eixos.grid(axis='x', alpha=0.22, zorder=0)
    eixos.tick_params(axis='y', length=0, pad=7)
    eixos.set_xlabel('Registros de zeladoria')
    eixos.set_title(titulo, loc='left', pad=13, fontweight='semibold')
    for lado in ('top', 'left', 'right'):
        eixos.spines[lado].set_visible(False)
    for extensao in ('.png', '.svg'):
        figura.savefig(caminho.with_suffix(extensao), dpi=260, facecolor='white')
    plt.close(figura)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('auditoria', type=Path)
    parser.add_argument('saida', type=Path)
    args = parser.parse_args()
    resultado = json.loads(args.auditoria.read_text(encoding='utf-8-sig'))['resultado']
    args.saida.mkdir(parents=True, exist_ok=True)

    por_total = itemgetter('total')
    tipos = sorted(resultado['zeladoriaPorTipo'], key=por_total, reverse=True)[:7]
    servicos = [(linha['tipo'], linha['total']) for linha in tipos]
    demais = resultado['zeladoria']['total'] - sum(total for _, total in servicos)
    servicos.append(('Demais serviços', demais))
    barras(servicos, 'Serviços mais frequentes no recorte de zeladoria',
           args.saida / 'registros-por-servico')

    identificados = (linha for linha in resultado['zeladoriaPorBairro'] if linha['bairro'])
    bairros = sorted(identificados, key=por_total, reverse=True)[:8]
    barras([(linha['bairro'], linha['total']) for linha in bairros],
           'Bairros com mais registros de zeladoria', args.saida / 'registros-por-bairro')


if __name__ == '__main__':
    main()
