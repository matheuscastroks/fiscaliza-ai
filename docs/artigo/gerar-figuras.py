"""Gera as figuras da auditoria anual a partir dos agregados e limites do SIURB."""

import argparse
import json
import unicodedata
from pathlib import Path

import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import colors, ticker
from matplotlib.collections import PatchCollection
from matplotlib.patches import PathPatch
from matplotlib.path import Path as PlotPath


def nome_normalizado(nome):
    return ''.join(c for c in unicodedata.normalize('NFKD', nome.casefold())
                   if not unicodedata.combining(c)).strip()


def salvar(figura, saida, nome):
    for extensao in ('png', 'svg'):
        figura.savefig(saida / f'{nome}.{extensao}', dpi=300, bbox_inches='tight')
    plt.close(figura)


def barras(resultado, saida):
    tipos = sorted(resultado['zeladoriaPorTipo'][:7],
                   key=lambda linha: linha['percentualSemCoordenada'])
    figura, eixos = plt.subplots(figsize=(8, 4.3), layout='constrained')
    valores = [linha['percentualSemCoordenada'] for linha in tipos]
    eixos.barh([linha['tipo'] for linha in tipos], valores, color='#236879')
    eixos.bar_label(eixos.containers[0], labels=[f'{v:.1f}%'.replace('.', ',') for v in valores], padding=4)
    eixos.set(xlim=(0, 60), xlabel='Chamados sem coordenada válida (%)',
              title='Sete serviços de zeladoria com mais chamados')
    salvar(figura, saida, 'coordenadas-por-servico')


def serie(resultado, saida):
    meses = resultado['zeladoriaPorMes']
    valores = [linha['percentualSemCoordenada'] for linha in meses]
    posicoes = range(len(meses))
    figura, eixos = plt.subplots(figsize=(8, 3.7), layout='constrained')
    eixos.plot(posicoes, valores, color='#236879', marker='o', markersize=4)
    eixos.scatter([0, len(meses)-1], [valores[0], valores[-1]], marker='s',
                  facecolors='white', edgecolors='#236879', zorder=3, label='Mês parcial')
    eixos.axhline(resultado['zeladoria']['percentualSemCoordenada'], color='#505760',
                  linestyle='--', linewidth=1, label='Percentual do período')
    eixos.set(ylim=(30, 45), ylabel='Sem coordenada válida (%)', title='Cobertura espacial por mês')
    eixos.set_xticks(posicoes, [f"{m['mes'][5:]}/{m['mes'][2:4]}" for m in meses], rotation=40)
    eixos.yaxis.set_major_locator(ticker.MultipleLocator(5))
    eixos.legend(frameon=False, loc='upper center', ncols=2)
    salvar(figura, saida, 'coordenadas-por-mes')


def mapa(resultado, geojson, saida):
    if geojson.get('type') != 'FeatureCollection' or len(geojson.get('features', [])) != 167:
        raise ValueError('Esperados os 167 limites de bairro do SIURB.')
    dados = {nome_normalizado(r['bairro']): r for r in resultado['zeladoriaPorBairro'] if r['bairro']}
    figura, eixos = plt.subplots(figsize=(8, 4.8), layout='constrained')
    malha, valores, ausentes = [], [], []
    correspondencias = set()
    for bairro in geojson['features']:
        nome = nome_normalizado(bairro['properties']['nome'])
        linha = dados.get(nome)
        if linha:
            correspondencias.add(nome)
        geometria = bairro['geometry']
        poligonos = geometria['coordinates']
        if geometria['type'] == 'Polygon':
            poligonos = [poligonos]
        for aneis in poligonos:
            vert, codigos = [], []
            for anel in aneis:
                vert.extend([(p[0], p[1]) for p in anel])
                codigos.extend([PlotPath.MOVETO] + [PlotPath.LINETO] * (len(anel)-2) + [PlotPath.CLOSEPOLY])
            forma = PathPatch(PlotPath(vert, codigos))
            if linha and linha['total'] >= 1000:
                malha.append(forma)
                valores.append(linha['percentualSemCoordenada'])
            else:
                ausentes.append(forma)
    faltam = sorted(set(dados) - correspondencias)
    print(f'Bairros associados pelo nome: {len(correspondencias)}. Nomes sem associação: {faltam}')
    norm = colors.Normalize(vmin=0, vmax=max(60, max(valores)))
    camadas = PatchCollection(malha, cmap='YlGnBu', norm=norm, edgecolor='white', linewidth=.25)
    camadas.set_array(valores)
    eixos.add_collection(PatchCollection(ausentes, facecolor='#d7dbe0', edgecolor='white', linewidth=.3))
    eixos.add_collection(camadas)
    eixos.autoscale()
    eixos.set_aspect(1.087)
    eixos.set_axis_off()
    eixos.set_title('Chamados sem coordenada válida por bairro')
    eixos.text(.5, -.015, 'Cinza: menos de 1.000 chamados ou sem associação de nome.',
               transform=eixos.transAxes, ha='center', fontsize=8)
    figura.colorbar(camadas, ax=eixos, location='bottom', shrink=.65, pad=.07,
                    label='Chamados sem coordenada válida (%)')
    salvar(figura, saida, 'coordenadas-por-bairro')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('auditoria', type=Path)
    parser.add_argument('geojson', type=Path)
    parser.add_argument('saida', type=Path)
    args = parser.parse_args()
    args.saida.mkdir(parents=True, exist_ok=True)
    plt.rcParams.update({'axes.spines.top': False, 'axes.spines.right': False,
                         'font.family': 'DejaVu Sans', 'font.size': 10})
    resultado = json.loads(args.auditoria.read_text(encoding='utf-8'))['resultado']
    barras(resultado, args.saida)
    serie(resultado, args.saida)
    mapa(resultado, json.loads(args.geojson.read_text(encoding='utf-8-sig')), args.saida)


if __name__ == '__main__':
    main()
