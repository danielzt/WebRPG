"""Gera os ícones do app (public/icones/) a partir de um castelo em pixel art 32x32. Uso: python tools/icones.py"""
from pathlib import Path
from PIL import Image

PAL = {'.': None, 'c': '#2A1A10', 'n': '#1B1030', 'N': '#3B2A5A', 'p': '#D8C4A2', 'P': '#B8A482', 's': '#8A7E6A',
       'k': '#2A1A14', 'y': '#FFE08A', 'Y': '#E8B84A', 'r': '#C0392B', 'w': '#FFF4DC', 'g': '#3E7A3A'}
CASTELO = [
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNwNNNNNNNNNNNNNNNN',
    'NNNNwNNNNNNNNNywyNNNNNNNNNNNNwNN',
    'NNNNNNNNNNNNNNNyNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNsNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNpppNNNNNNNNNNNNNNN',
    'NNNNNNrrNNNNNpPpPpNNNNNNNrrNNNNN',
    'NNNNNNrNNNNNNpppppNNNNNNNrNNNNNN',
    'NNNNNNsNNNNNNpkykpNNNNNNNsNNNNNN',
    'NNNNNpppNNNNNpkykpNNNNNNpppNNNNN',
    'NNNNpPpPpNNNNpppppNNNNNpPpPpNNNN',
    'NNNNpppppNNNNpppppNNNNNpppppNNNN',
    'NNNNpkypPNNNNpppppNNNNNpkyppNNNN',
    'NNNNpppppNNNpPpPpPpNNNNpppppNNNN',
    'NNNNpppppNpPpPpPpPpPpNNpppppNNNN',
    'NNNNpppppppppppppppppppppppPNNNN',
    'NNNNpppppppppppppppppppppppPNNNN',
    'NNNNpppppppkyppppppykppppppPNNNN',
    'NNNNpppppppkyppppppykppppppPNNNN',
    'NNNNpppppppppppppppppppppppPNNNN',
    'NNNNppppppppppkkkkppppppppPPNNNN',
    'NNNNpppppppppkkkkkkpppppppPPNNNN',
    'NNNNppppppppkkkyykkkppppppPPNNNN',
    'NNNNppppppppkkkkkkkkppppppPPNNNN',
    'NNNNppppppppkkkkkkkkppppppPPNNNN',
    'gggggggggggggggggggggggggggggggg',
    'gggggggggggggYYgggggggggggggggggg'[:32],
    'ggggggggggggYyyYggggggggggggggggg'[:32],
    'gggggggggggYyyyyYgggggggggggggggg'[:32],
    'ggggggggggYyyyyyyYggggggggggggggg'[:32],
    'gggggggggYyyyyyyyyYgggggggggggggg'[:32],
    'ggggggggYyyyyyyyyyyYggggggggggggg'[:32],
]

def desenho() -> Image.Image:
    im = Image.new('RGBA', (32, 32))
    for y, linha in enumerate(CASTELO):
        for x, ch in enumerate(linha.ljust(32, 'N')[:32]):
            im.putpixel((x, y), Image.new('RGBA', (1, 1), PAL[ch]).getpixel((0, 0)) if PAL[ch] else (0, 0, 0, 0))
    return im

def main():
    pasta = Path(__file__).resolve().parent.parent / 'public' / 'icones'
    pasta.mkdir(exist_ok=True)
    d = desenho()
    for tam in (192, 512):
        d.resize((tam, tam), Image.NEAREST).save(pasta / f'icone-{tam}.png')
    # maskable: o Android recorta em círculo; o desenho fica nos 80% do meio, com a cor do céu em volta
    m = Image.new('RGBA', (40, 40), PAL['N'])
    m.paste(d, (4, 4))
    m.resize((512, 512), Image.NEAREST).save(pasta / 'icone-maskable-512.png')
    d.resize((180, 180), Image.NEAREST).save(pasta / 'apple-touch-icon.png')  # iPhone (Adicionar à Tela de Início)
    print('ok', pasta)

if __name__ == '__main__':
    main()
