# Repasse un MP3 à débit variable (Suno) en débit fixe, sans toucher au son : les mêmes données, rangées dans des trames toutes de la même taille.
# Pourquoi : à débit variable, un navigateur qui saute à une seconde d'une chanson tombe jusqu'à 0,24 s à côté (mesuré sur Chromium) ; à débit
# fixe, il tombe juste. À faire pour toute chanson où le jeu saute (`loopTo`, `finaleAt`, cueSong de web/js/ui/audio.js).
#   python3 tools/musique/debit-fixe.py entrée.mp3 sortie.mp3 224     (48 kHz stéréo ; « trop gros » : prendre 256 ou 320)
# Vérifier que le son est le même : ffmpeg -v error -i <fichier> -f s16le - | md5sum, sur les deux.
import sys

RATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
HZ = [44100, 48000, 32000]
HEAD, RESERVOIR = 36, 511  # en-tête et informations d'une trame ; ce qu'une trame peut emprunter aux précédentes (octets)


def crc16(data):
    c = 0
    for x in data:
        c ^= x
        for _ in range(8):
            c = (c >> 1) ^ 0xA001 if c & 1 else c >> 1
    return c


def frames(data):
    p, out = 0, []
    while p + 4 <= len(data):
        h = data[p:p + 4]
        assert h[0] == 0xFF and h[1] & 0xFE == 0xFA, f'pas une trame MP3 à {p} (métadonnées à retirer ?)'
        n = 144000 * RATES[h[2] >> 4] // HZ[h[2] >> 2 & 3] + (h[2] >> 1 & 1)
        out.append(data[p:p + n])
        p += n
    return out


src, dst, kbps = sys.argv[1], sys.argv[2], int(sys.argv[3])
first, *rest = frames(open(src, 'rb').read())
size = 144000 * kbps // 48000
room = size - HEAD
header = lambda h: bytes([h[0], h[1] | 1, RATES.index(kbps) << 4 | h[2] & 0x0D, h[3]])

read, tape, heads = b'', bytearray(), []
for n, f in enumerate(rest):
    k = 4 if f[1] & 1 else 6  # une somme de contrôle suit parfois l'en-tête : inutile ici
    side, bits = bytearray(f[k:k + 32]), int.from_bytes(f[k:k + 32], 'big')
    start = len(read) - (bits >> 247)
    read += f[k + 32:]
    length = (sum(bits >> (224 - i * 59) & 0xFFF for i in range(4)) + 7) // 8
    at = max(len(tape), n * room - RESERVOIR)
    assert at + length <= (n + 1) * room, f'trop gros à la trame {n}'
    tape += b'\0' * (at - len(tape)) + read[start:start + length]
    back = n * room - at
    side[0], side[1] = back >> 1, side[1] & 0x7F | (back & 1) << 7
    heads.append(header(f) + bytes(side))
tape += b'\0' * (len(heads) * room - len(tape))

# La première trame dit la longueur et ce que l'encodeur a ajouté au début et à la fin.
k = first.index(b'Xing')
info = bytearray((header(first) + first[4:]).ljust(size, b'\0')[:size])
info[k:k + 4] = b'Info'
info[k + 12:k + 16] = (size * (len(heads) + 1)).to_bytes(4, 'big')
info[k + 16:k + 116] = bytes(i * 256 // 100 for i in range(100))
info[190:192] = crc16(info[:190]).to_bytes(2, 'big')
open(dst, 'wb').write(bytes(info) + b''.join(h + bytes(tape[i * room:(i + 1) * room]) for i, h in enumerate(heads)))
