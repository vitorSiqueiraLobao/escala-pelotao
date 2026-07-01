"""
ESCALA DE FAXINA - PELOTAO (24 integrantes) - VERSAO ALEATORIZADA
==================================================================
- 8 militares de faxina por dia: 4 Atletas + 4 Barrigas Brancas
- 6 dias de trabalho por semana (domingo a sexta) - SABADO E FOLGA
- Atletas: 8 no total -> 2 grupos de 4 -> alternam dia sim, dia nao
  (cada atleta folga 1 dia entre uma escala e outra)
- Barrigas Brancas: 16 no total -> 4 grupos de 4 -> rodam a cada 4 dias
  (cada um folga 3 dias e volta no 4 dia seguinte)

O QUE MUDOU (aleatorizacao)
----------------------------
1) Os GRUPOS sao formados por sorteio (random.shuffle), nao mais pela
   ordem em que os nomes aparecem nas listas ATLETAS / BARRIGAS_BRANCAS.
2) A ORDEM em que os grupos entram na escala (qual grupo trabalha
   primeiro, segundo, etc.) tambem e sorteada.
3) Esse sorteio e feito UMA VEZ (na primeira execucao, ou quando voce
   pedir reiniciar=True) e depois fica salvo em estado_escala.json,
   entao a escala continua consistente e justa entre execucoes -
   ninguem fica "sempre no mesmo grupo" so por causa da ordem da lista,
   mas tambem nao re-sorteia toda hora (o que quebraria a justica do
   rodizio).
4) Se quiser um sorteio 100% novo a cada geracao (grupos diferentes toda
   vez), use a flag RESSORTEAR_GRUPOS_SEMPRE = True mais abaixo -
   atencao: isso quebra a garantia de "cada um folga X dias exatos",
   pois os grupos deixam de ser fixos ao longo do tempo.

Como usar
---------
1) Preencha as listas ATLETAS (8 nomes) e BARRIGAS_BRANCAS (16 nomes)
2) Rode o script: python escala_faxina.py
3) Ele imprime a escala das proximas semanas e salva o progresso
4) Quando precisar de mais dias, rode de novo -> continua a partir de onde
   a rotacao parou (nao reinicia do zero, nem re-sorteia os grupos)
"""

import json
import os
import random
from datetime import date, timedelta

import pandas as pd

ARQUIVO_ESTADO = "estado_escala.json"

ATLETAS_POR_DIA = 4
BARRIGAS_POR_DIA = 4

# Se True, sorteia grupos NOVOS a cada chamada de gerar_escala (nao
# recomendado para manter a folga justa - deixe False no dia a dia).
RESSORTEAR_GRUPOS_SEMPRE = False

# ------------------------------------------------------------------
# 1) CADASTRO DOS INTEGRANTES - edite os nomes abaixo (8 + 16 = 24)
# ------------------------------------------------------------------
ATLETAS = [
    "Naziozenio", "Gabriel_Pena", "Leandro_Ferreira", "Dornelles",
    "Vilarins", "Koppe", "Rosenthal", "Pedro_Xavier",
]

BARRIGAS_BRANCAS = [
    "Thales", "Bezerra", "Da_Cruz", "Pires",
    "G_Lazzarotto", "Davi", "Wallison", "Lobao",
    "Petherson", "Zidane", "Matsunaga", "S_Augusto",
    "Marcelo_Gitirana", "Carmo", "Christofari", "Mariano"
]

DIAS_SEMANA_PT = {
    0: "Segunda", 1: "Terca", 2: "Quarta", 3: "Quinta",
    4: "Sexta", 5: "Sabado", 6: "Domingo",
}


def dividir_em_grupos(lista, tamanho_grupo):
    """Divide a lista em grupos fixos de tamanho_grupo pessoas."""
    if len(lista) % tamanho_grupo != 0:
        raise ValueError(
            f"A lista com {len(lista)} pessoas nao divide exatamente "
            f"em grupos de {tamanho_grupo}."
        )
    return [lista[i:i + tamanho_grupo] for i in range(0, len(lista), tamanho_grupo)]


def sortear_grupos(lista, tamanho_grupo, seed=None):
    """Embaralha a lista (copia) e divide em grupos - sorteio de quem
    fica junto em cada grupo."""
    embaralhada = lista.copy()
    rng = random.Random(seed)
    rng.shuffle(embaralhada)
    return dividir_em_grupos(embaralhada, tamanho_grupo)


def carregar_estado():
    if os.path.exists(ARQUIVO_ESTADO):
        with open(ARQUIVO_ESTADO, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


def salvar_estado(estado):
    with open(ARQUIVO_ESTADO, "w", encoding="utf-8") as f:
        json.dump(estado, f, ensure_ascii=False, indent=2)


def proximo_dia_util(data_atual):
    """Pula sabado (folga)."""
    while data_atual.weekday() == 5:
        data_atual += timedelta(days=1)
    return data_atual


def obter_grupos(estado, reiniciar):
    """
    Retorna (grupos_atletas, grupos_barrigas), sorteando-os se for a
    primeira vez (ou se reiniciar=True), e salvando o resultado do
    sorteio no dicionario de estado para as proximas execucoes.
    """
    se_precisa_sortear = (
        reiniciar
        or "grupos_atletas" not in estado
        or "grupos_barrigas" not in estado
        or RESSORTEAR_GRUPOS_SEMPRE
    )

    if se_precisa_sortear:
        grupos_atletas = sortear_grupos(ATLETAS, ATLETAS_POR_DIA)
        grupos_barrigas = sortear_grupos(BARRIGAS_BRANCAS, BARRIGAS_POR_DIA)
        estado["grupos_atletas"] = grupos_atletas
        estado["grupos_barrigas"] = grupos_barrigas
    else:
        grupos_atletas = estado["grupos_atletas"]
        grupos_barrigas = estado["grupos_barrigas"]

    return grupos_atletas, grupos_barrigas


def gerar_escala(data_inicio, num_dias_uteis, reiniciar=False):
    """
    Gera a escala a partir de data_inicio, avancando num_dias_uteis dias
    de trabalho (pulando sabados). Continua o rodizio salvo em disco,
    a menos que reiniciar=True (nesse caso os grupos sao re-sorteados
    do zero e os indices voltam a 0).
    """
    estado = {} if reiniciar else carregar_estado()

    grupos_atletas, grupos_barrigas = obter_grupos(estado, reiniciar)
    n_grupos_atletas = len(grupos_atletas)      # 8/4 = 2 -> folga 1 dia
    n_grupos_barrigas = len(grupos_barrigas)    # 16/4 = 4 -> folga 3 dias

    idx_a = 0 if reiniciar else estado.get("indice_atletas", 0)
    idx_b = 0 if reiniciar else estado.get("indice_barrigas", 0)

    linhas = []
    data_atual = proximo_dia_util(data_inicio)

    for _ in range(num_dias_uteis):
        grupo_do_dia = (
            [(nome, "Atleta") for nome in grupos_atletas[idx_a % n_grupos_atletas]]
            + [(nome, "Barriga Branca") for nome in grupos_barrigas[idx_b % n_grupos_barrigas]]
        )
        for nome, categoria in grupo_do_dia:
            linhas.append({
                "Data": data_atual.strftime("%d/%m/%Y"),
                "Dia da Semana": DIAS_SEMANA_PT[data_atual.weekday()],
                "Integrante": nome,
                "Categoria": categoria,
            })
        idx_a = (idx_a + 1) % n_grupos_atletas
        idx_b = (idx_b + 1) % n_grupos_barrigas
        data_atual = proximo_dia_util(data_atual + timedelta(days=1))

    estado["indice_atletas"] = idx_a
    estado["indice_barrigas"] = idx_b
    salvar_estado(estado)
    return pd.DataFrame(linhas)


if _name_ == "_main_":
    assert len(ATLETAS) + len(BARRIGAS_BRANCAS) == 24, (
        "O pelotao deve ter 24 integrantes no total (8 Atletas + 16 Barrigas Brancas)."
    )

    # Gera a escala das proximas 2 semanas de trabalho (12 dias uteis,
    # ja que sabado nao conta). Ajuste num_dias_uteis conforme precisar.
    # Use reiniciar=True para sortear grupos novos do zero.
    df = gerar_escala(data_inicio=date.today(), num_dias_uteis=12, reiniciar=False)

    pd.set_option("display.max_rows", None)
    pd.set_option("display.width", 120)
    print(df.to_string(index=False))

    df.to_csv("escala_faxina.csv", index=False, encoding="utf-8-sig")
    print("\nEscala salva em escala_faxina.csv")
    print("Progresso e sorteio dos grupos salvos em", ARQUIVO_ESTADO)