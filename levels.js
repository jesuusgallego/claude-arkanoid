// Definición de niveles (script clásico: define globales).
// Cada nivel es un array de filas; cada fila tiene 13 caracteres, uno por bloque.
// Máximo 8 filas por nivel.

const BRICK_CHARS = {
  R: 'red', Y: 'yellow', C: 'cyan', M: 'magenta',
  P: 'hotpink', G: 'green', X: 'gray',
  // '.' = hueco sin bloque
};

const LEVELS = [
  // Nivel 1 — rejilla clásica (78 bloques)
  [
    'RRRRRRRRRRRRR',
    'YYYYYYYYYYYYY',
    'CCCCCCCCCCCCC',
    'MMMMMMMMMMMMM',
    'PPPPPPPPPPPPP',
    'GGGGGGGGGGGGG',
  ],
  // Nivel 2 — pirámide con base gray (36 de color + 13 gray)
  [
    '......R......',
    '.....YYY.....',
    '....CCCCC....',
    '...MMMMMMM...',
    '..PPPPPPPPP..',
    '.GGGGGGGGGGG.',
    'XXXXXXXXXXXXX',
  ],
  // Nivel 3 — ajedrez (21 de color + 18 gray)
  [
    'R.Y.C.M.P.G.R',
    '.X.X.X.X.X.X.',
    'Y.C.M.P.G.R.Y',
    '.X.X.X.X.X.X.',
    'C.M.P.G.R.Y.C',
    '.X.X.X.X.X.X.',
  ],
  // Nivel 4 — marco gray (36 de color + 38 gray)
  [
    'XXXXXXXXXXXXX',
    'X...........X',
    'X.RRRRRRRRR.X',
    'X.YYYYYYYYY.X',
    'X.CCCCCCCCC.X',
    'X.PPPPPPPPP.X',
    'X...........X',
    'XXXXXXXXXXXXX',
  ],
  // Nivel 5 — rombo (25 de color + 15 gray)
  [
    '......X......',
    '.....XRX.....',
    '....XRYRX....',
    '...XRYCYRX...',
    '..XRYCMCYRX..',
    '...XRYCYRX...',
    '....XRYRX....',
    '.....XRX.....',
  ],
];
