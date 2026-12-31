// Les logos des chargeurs (choix du propriétaire, 2026-12-30 : « A. Plaque ») : une plaque à la couleur de la maison, le signe en crème, à côté
// de leur nom (contrats, liste « Qui vous fait confiance » du siège). Un nouveau chargeur (data/clients.js) a besoin de son logo ici : la
// couleur de sa maison, puis ses pièces dans un carré de 64 × 64, de la première posée à la dernière. m : le signe ; s : sa part d'ombre ;
// l : sa part claire ; k : un creux, à la couleur de la plaque ; toute autre couleur s'écrit telle quelle.
import { h } from './dom.js';

const INK = '#22303c', CREAM = '#fdf6e3', SHADE = '#e9d9b4';
const LOGOS = {
  // Le Conseil maritime : la rose des vents du sol de sa salle (ui/councilscene.js rostrum), marine et laiton (choix du propriétaire, 2026-12-30).
  conseil: ['#1b2d59',
    ['#e0b14a', 'M7 32a25 25 0 1 0 50 0a25 25 0 1 0 -50 0ZM11.5 32a20.5 20.5 0 1 1 41 0a20.5 20.5 0 1 1 -41 0Z'],
    ['s', 'M32 32L32 39L45.4 45.4ZM32 32L39 32L45.4 45.4ZM32 32L25 32L18.6 45.4ZM32 32L32 39L18.6 45.4ZM32 32L32 25L18.6 18.6ZM32 32L25 32L18.6 18.6ZM32 32L39 32L45.4 18.6ZM32 32L32 25L45.4 18.6Z'],
    ['m', 'M32 32L25.6 25.6L32 -1ZM32 32L38.4 25.6L65 32ZM32 32L38.4 38.4L32 65ZM32 32L25.6 38.4L-1 32Z'],
    ['#e0b14a', 'M32 32L38.4 25.6L32 -1ZM32 32L38.4 38.4L65 32ZM32 32L25.6 38.4L32 65ZM32 32L25.6 25.6L-1 32Z'],
  ],
  // Soufflé Grains : un soufflé qui a levé.
  beauce: ['#c98a1b',
    ['m', 'M12 33C5 27 9 15 19 17C22 7 42 7 45 17C55 15 59 27 52 33Z'],
    ['l', 'M17 24C18 19 24 21 25 17C27 12 35 12 36 15C31 15 30 20 26 21C23 22 21 27 17 24Z'],
    ['m', 'M11 35H53L49 56H15Z'],
    ['k', 'M20 40h3.4l1.2 11.5h-3.4zM30.3 40h3.4v11.5h-3.4zM40.6 40h3.4l-1.2 11.5h-3.4z'],
  ],
  // Pampa Granos SA : un épi de blé.
  pampa: ['#7c8b2c',
    ['m', 'M30 20L30 62L34 62L34 20ZM37 10A5 9 0 1 1 27 10A5 9 0 1 1 37 10ZM25.8 17.6A4.5 9 -32 1 1 18.2 22.4A4.5 9 -32 1 1 25.8 17.6ZM45.8 22.4A4.5 9 32 1 1 38.2 17.6A4.5 9 32 1 1 45.8 22.4ZM24.8 30.6A4.5 9 -32 1 1 17.2 35.4A4.5 9 -32 1 1 24.8 30.6ZM46.8 35.4A4.5 9 32 1 1 39.2 30.6A4.5 9 32 1 1 46.8 35.4ZM23.8 43.6A4.5 9 -32 1 1 16.2 48.4A4.5 9 -32 1 1 23.8 43.6ZM47.8 48.4A4.5 9 32 1 1 40.2 43.6A4.5 9 32 1 1 47.8 48.4Z'],
  ],
  // Cargoyle Grain : une gargouille.
  prairie: ['#6a5a7c',
    ['s', 'M8 4C8 14 12 20 20 22L25 14C17 14 12 10 8 4ZM56 4C56 14 52 20 44 22L39 14C47 14 52 10 56 4Z'],
    ['m', 'M20 16H44L49 24L63 20C61 31 56 36 48 37C47 50 41 60 32 60C23 60 17 50 16 37C8 36 3 31 1 20L15 24Z'],
    ['k', 'M19 27L30 32C28 37 21 36 19 27ZM45 27L34 32C36 37 43 36 45 27ZM22 45H42L39 53L36 48L32 53L28 48L25 53Z'],
  ],
  // Moulins du Nil : un moulin sur le fleuve.
  nil: ['#2b7f98',
    ['m', 'M25 22H39L44 52H20Z'],
    ['s', 'M4 53C10 49 14 49 18 53C22 57 27 57 32 53C37 49 42 49 46 53C50 57 55 57 60 53V61H4Z'],
    ['m', 'M32 24L33.1 19.4L44.4 2.4L53.6 11.6L36.6 22.9ZM32 24L36.6 25.1L53.6 36.4L44.4 45.6L33.1 28.6ZM32 24L30.9 28.6L19.6 45.6L10.4 36.4L27.4 25.1ZM32 24L27.4 22.9L10.4 11.6L19.6 2.4L30.9 19.4Z'],
    ['k', 'M29 24a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z'],
    ['k', 'M29.5 52v-5a2.5 2.5 0 0 1 5 0v5z'],
  ],
  // Rio Tinted Iron : des lunettes teintées, rouge fer.
  pilbara: ['#a5402a',
    ['m', 'M3 23H61V30C59 30 58 32 57.5 34C56 45 50 49 43.5 49C37 49 35 42 34 35.5C33.5 33 30.5 33 30 35.5C29 42 27 49 20.5 49C14 49 8 45 6.5 34C6 32 5 30 3 30Z'],
    ['l', 'M12 30H19L13.5 40C11.5 37 11 33 12 30ZM39 30H46L40.5 40C38.5 37 38 33 39 30Z'],
    ['s', 'M3 17.5H61V22H3Z'],
  ],
  // Ferro Atlântico : une enclume sur l'océan.
  ferro: ['#2f5f86',
    ['m', 'M20 6H60V14C50 15 43 19 41 26V30H49V38H17V30H25V26C24 21 14 20 4 12H20Z'],
    ['s', 'M3 47C8 42 13 42 17.5 47C22 52 27 52 32 47C37 42 42 42 46.5 47C51 52 56 52 61 47V52C56 57 51 57 46.5 52C42 47 37 47 32 52C27 57 22 57 17.5 52C13 47 8 47 3 52Z'],
    ['m', 'M3 58C8 53 13 53 17.5 58C22 63 27 63 32 58C37 53 42 53 46.5 58C51 63 56 63 61 58V62C56 67 51 67 46.5 62C42 57 37 57 32 62C27 67 22 67 17.5 62C13 57 8 57 3 62Z'],
  ],
  // Huanghai Steelworks : une aciérie.
  huanghai: ['#b48a1e',
    ['s', 'M44 4H54V34H44Z'],
    ['m', 'M4 58V26L18 34V26L32 34V26L46 34H60V58Z'],
    ['m', 'M10 58V46H22V58Z'],
    ['k', 'M29 43h8v7h-8zM43 43h8v7h-8z'],
    ['m', 'M38 6C38 0 28 -1 26 5C20 3 17 9 21 12H36C40 12 41 8 38 6Z'],
  ],
  // Glenshore Coal : une vallée (glen) qui finit au rivage (shore).
  hunterbank: ['#2f3b45',
    ['s', 'M28 42L45 10L64 42Z'],
    ['m', 'M0 42L19 14L37 42Z'],
    ['k', 'M19 14L25.5 23.5L21 22L18 27L13.5 22.5Z'],
    ['m', 'M3 50C8 45 13 45 17.5 50C22 55 27 55 32 50C37 45 42 45 46.5 50C51 55 56 55 61 50V54C56 59 51 59 46.5 54C42 49 37 49 32 54C27 59 22 59 17.5 54C13 49 8 49 3 54Z'],
    ['s', 'M3 60C8 55 13 55 17.5 60C22 65 27 65 32 60C37 55 42 55 46.5 60C51 65 56 65 61 60V62.5C56 67.5 51 67.5 46.5 62.5C42 57.5 37 57.5 32 62.5C27 67.5 22 67.5 17.5 62.5C13 57.5 8 57.5 3 62.5Z'],
  ],
  // Kalahari Mining Co. : un acacia sous le soleil.
  kalahari: ['#c8702a',
    ['l', 'M37 14a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z'],
    ['m', 'M3 33C4 24 14 20 22 21C30 17 45 20 48 25C56 25 61 29 61 33C50 37 14 37 3 33Z'],
    ['m', 'M29 34H35L36 58H42V62H20V58H27ZM30 47L16 35H21L31 43ZM34 45L46 35H51L35 50Z'],
  ],
  // Agrifert Méditerranée : une pousse dans une terre nourrie.
  agrifert: ['#4c8f3a',
    ['m', 'M30 48C30 38 30 34 29 28C16 30 7 22 6 7C20 7 29 12 31 23C34 12 43 5 58 6C58 20 48 29 34 28C34 34 34 40 34 48Z'],
    ['s', 'M5 60C8 50 20 46 32 46C44 46 56 50 59 60Z'],
    ['k', 'M18 55a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM30 52a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM42 55a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z'],
  ],
  // Kaléidoscope Potasse : ce qu'on voit dans un kaléidoscope.
  potasse: ['#a63d7d',
    ['m', 'M32 2L40.5 17.3L23.5 17.3ZM58 17L49 32L40.5 17.3ZM58 47L40.5 46.7L49 32ZM32 62L23.5 46.7L40.5 46.7ZM6 47L15 32L23.5 46.7ZM6 17L23.5 17.3L15 32Z'],
    ['s', 'M33.5 29.4L33.7 16.1L44.9 22.6ZM35 32L46.6 25.5L46.6 38.5ZM33.5 34.6L44.9 41.4L33.7 47.9ZM30.5 34.6L30.3 47.9L19.1 41.4ZM29 32L17.4 38.5L17.4 25.5ZM30.5 29.4L19.1 22.6L30.3 16.1Z'],
    ['m', 'M27 32a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z'],
  ],
  // Chevrette Petroleum : une petite chèvre.
  gulfcrest: ['#1f7a5c',
    ['s', 'M22 24C15 20 11 12 13 4C17 11 23 14 28 19ZM42 24C49 20 53 12 51 4C47 11 41 14 36 19Z'],
    ['m', 'M23 20H41L45 26L57 25C55 33 50 35 45 34L41 48C40 53 36 55 32 55C28 55 24 53 23 48L19 34C14 35 9 33 7 25L19 26Z'],
    ['m', 'M28.5 55.5H35.5L32 63Z'],
    ['k', 'M24.5 32l5 2.5l-4 3zM39.5 32l-5 2.5l4 3zM28.5 46h7l-3.5 4z'],
  ],
  // Delta Bonny Oil : un delta et sa goutte de pétrole.
  bonny: ['#1f6d6a',
    ['m', 'M32 3L63 59H1Z'],
    ['k', 'M32 19C39 30 42 35 42 41A10 10 0 0 1 22 41C22 35 25 30 32 19Z'],
    ['l', 'M27 41A5 5 0 0 0 32 46V49A8 8 0 0 1 24 41Z'],
  ],
  // Raffineries de l'Étang : le canard de l'étang.
  petromar: ['#3579b1',
    ['m', 'M20 6C28 6 33 11 33 18C33 23 30 26 30 30C38 31 46 30 58 22C60 38 52 49 36 49H26C14 49 8 42 9 34C10 28 15 26 15 22L3 22C4 17 8 16 11 14C13 9 16 6 20 6Z'],
    ['k', 'M18.4 15a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z'],
    ['s', 'M26 37C34 40 42 38 48 34C46 42 40 45 34 44C30 43 27 41 26 37Z'],
    ['m', 'M3 57C8 52 13 52 17.5 57C22 62 27 62 32 57C37 52 42 52 46.5 57C51 62 56 62 61 57V60C56 65 51 65 46.5 60C42 55 37 55 32 60C27 65 22 65 17.5 60C13 55 8 55 3 60Z'],
  ],
  // Reliable Refining : un baril vérifié.
  orient: ['#5b4b9a',
    ['m', 'M12 6H52V14H49V26H52V34H49V50H52V58H12V50H15V34H12V26H15V14H12Z'],
    ['k', 'M19 32L24 27L30 33L41 21L46 26L30 43Z'],
  ],
  // Lagune Énergie : l'éclair sur la lagune.
  lagune: ['#1798a0',
    ['m', 'M37 1L14 27H28L22 45L49 18H34Z'],
    ['m', 'M3 49C8 44 13 44 17.5 49C22 54 27 54 32 49C37 44 42 44 46.5 49C51 54 56 54 61 49V53C56 58 51 58 46.5 53C42 48 37 48 32 53C27 58 22 58 17.5 53C13 48 8 48 3 53Z'],
    ['s', 'M3 59C8 54 13 54 17.5 59C22 64 27 64 32 59C37 54 42 54 46.5 59C51 64 56 64 61 59V62C56 67 51 67 46.5 62C42 57 37 57 32 62C27 67 22 67 17.5 62C13 57 8 57 3 62Z'],
  ],
  // Bayou Fuels : l'alligator du bayou.
  bayou: ['#55702b',
    ['m', 'M2 31C2 25 6 23 12 24L34 25C36 17 47 16 49 24C57 26 62 30 63 38V46H40L4 38C2 36 2 34 2 31Z'],
    ['m', 'M6 43L40 51H63V56C50 59 22 56 7 49C5 47 5 45 6 43Z'],
    ['k', 'M39 25a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM6.3 28a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0Z'],
    ['l', 'M10 38l3 7l3-6zM19 40l3 7l3-6zM28 42l3 7l3-6z'],
  ],
  // Shenzhou Export Group : une jonque aux voiles lattées.
  shenzhou: ['#d1552c',
    ['m', 'M35 3C49 8 56 24 55 42H35Z'],
    ['s', 'M30 11C20 15 13 28 12 42H30Z'],
    ['k', 'M34 14.5h15v2.2h-15zM34 23.5h19v2.2h-19zM34 32.5h21v2.2h-21zM14 23.5h17v2.2h-17zM12 32.5h19v2.2h-19z'],
    ['m', 'M2 44C12 49 50 49 62 42C60 53 54 61 46 61H18C10 61 4 54 2 44Z'],
  ],
  // Alibabord Trading : la lampe, et un feu rouge de bâbord.
  hansa: ['#b3202c',
    ['m', 'M6 28C12 27 17 31 21 33C26 30 38 30 43 33C49 33 50 25 57 26C62 27 62 37 53 40C49 48 41 51 32 51C21 51 17 41 6 28Z'],
    ['s', 'M23 53H41L45 59H19Z'],
    ['m', 'M24 29C26 23 38 23 40 29Z'],
    ['m', 'M29 20.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z'],
    ['k', 'M52 31.5C55 30.5 56.5 32 55 34.5C54 36 52 36.5 50.5 37Z'],
    ['#ffd34d', 'M7 24C1 19 6 14 5 8C11 11 14 19 7 24Z'],
  ],
  // Pacific Trade Link : deux maillons d'une chaîne.
  ptl: ['#1f5fa8',
    ['s', 'M57.9 6.2A21 13 -45 1 1 28.1 35.9A21 13 -45 1 1 57.9 6.2ZM51.5 12.5A12 4.5 -45 1 0 34.5 29.5A12 4.5 -45 1 0 51.5 12.5Z'],
    ['m', 'M35.9 28.1A21 13 -45 1 1 6.2 57.9A21 13 -45 1 1 35.9 28.1ZM29.5 34.5A12 4.5 -45 1 0 12.5 51.5A12 4.5 -45 1 0 29.5 34.5Z'],
  ],
  // Liebmehr Maschinen : « aimer plus » : un cœur dans un engrenage.
  rheinwerk: ['#3f4a57',
    ['m', 'M53.3 24.7L60.5 26.5L60.5 37.5L53.3 39.3L53 40.1L57.4 46.1L50.3 54.5L43.6 51.3L42.9 51.7L42.4 59.1L31.5 61L28.5 54.2L27.7 54.1L22.6 59.4L13 53.9L15 46.8L14.5 46.2L7.1 46.9L3.4 36.5L9.5 32.4L9.5 31.6L3.4 27.5L7.1 17.1L14.5 17.8L15 17.2L13 10.1L22.6 4.6L27.7 9.9L28.5 9.8L31.5 3L42.4 4.9L42.9 12.3L43.6 12.7L50.3 9.5L57.4 17.9L53 23.9Z'],
    ['#d8402f', 'M32 47C20 39 16 33 17 27C18 20 28 19 32 26C36 19 46 20 47 27C48 33 44 39 32 47Z'],
  ],
  // Yotsubishi Heavy Industries : yotsu, quatre : une fleur à quatre pétales.
  kanto: ['#2d3f86',
    ['m', 'M32 3L41 17L32 31L23 17ZM32 33L41 47L32 61L23 47Z'],
    ['s', 'M17 23L31 32L17 41L3 32ZM47 23L61 32L47 41L33 32Z'],
    ['l', 'M32 27L37 32L32 37L27 32Z'],
  ],
  // Bosphore Équipements : le pont entre deux rives.
  bosphore: ['#7b2f45',
    ['s', 'M0 40V36C9 34 14 24 17 10H20C23 28 41 28 44 10H47C50 24 55 34 64 36V40C54 38 49 31 45.5 21C41 35 23 35 18.5 21C15 31 10 38 0 40Z'],
    ['m', 'M14 6H23V56H14ZM41 6H50V56H41Z'],
    ['m', 'M0 40H64V46H0Z'],
    ['m', 'M3 57C8 52 13 52 17.5 57C22 62 27 62 32 57C37 52 42 52 46.5 57C51 62 56 62 61 57V60C56 65 51 65 46.5 60C42 55 37 55 32 60C27 65 22 65 17.5 60C13 55 8 55 3 60Z'],
  ],
  // Emscher Stahlhandel : une bobine d'acier.
  ruhrstahl: ['#56718a',
    ['s', 'M32 6H56V12H32ZM30 52H60V58H30Z'],
    ['m', 'M3 32a27 27 0 1 0 54 0a27 27 0 1 0 -54 0Z'],
    ['k', 'M8.5 32a21.5 21.5 0 1 0 43 0a21.5 21.5 0 1 0 -43 0Z'],
    ['m', 'M12 32a18 18 0 1 0 36 0a18 18 0 1 0 -36 0Z'],
    ['k', 'M17.5 32a12.5 12.5 0 1 0 25 0a12.5 12.5 0 1 0 -25 0Z'],
    ['m', 'M21 32a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z'],
    ['k', 'M25.5 32a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z'],
    ['m', 'M30 52H62V59H30Z'],
  ],
  // Konkan Steel Traders : un palmier sur une poutre d'acier.
  konkan: ['#c05a6b',
    ['m', 'M29 48C33 40 34 32 32 22L37 21C40 31 39 40 36 48Z'],
    ['m', 'M34 22C28 10 14 8 5 18C14 16 19 17 23 20C14 21 9 27 9 36C16 28 24 24 34 22ZM34 22C40 9 54 8 61 19C52 16 48 17 44 20C53 22 57 28 57 37C51 28 44 24 34 22Z'],
    ['s', 'M34 22C31 14 33 7 40 2C40 10 39 16 34 22Z'],
    ['m', 'M6 47H58V52H37V56H58V61H6V56H27V52H6Z'],
  ],
  // Cacao d'Ivoire SA : une cabosse de cacao.
  ivoire: ['#a85a1c',
    ['m', 'M44.4 45.5A17 28 38 1 1 17.6 24.5A17 28 38 1 1 44.4 45.5Z'],
    ['k', 'M47 14C34 20 21 36 17 56L14.5 55C17 35 31 17 45 12ZM51 20C46 34 35 48 21 58L23.5 59.5C38 50 49 36 53 23Z'],
    ['s', 'M44 13L52 3L59 8L51 18Z'],
  ],
  // Serra Café Exportadora : serra, crête et scie : les deux dans un grain de café.
  serra: ['#6b4128',
    ['m', 'M46 5C59 12 62 31 53 45C44 59 29 64 18 59C5 52 2 33 11 19C20 5 35 0 46 5Z'],
    ['k', 'M43 3.5L49 6.5L38 17L47 26L30 30L37 41L21 43L24 60.5L18 59L14 40L28 37L20 26L38 22.5L31 14Z'],
  ],
  // Carte Grise Torréfaction : la tasse du torréfacteur, sur du gris.
  lebrun: ['#6e7278',
    ['s', 'M46 32H52A9 9 0 0 1 52 50H44V44H52A3 3 0 0 0 52 38H46Z'],
    ['m', 'M6 28H48V40C48 51 41 57 32 57H22C13 57 6 51 6 40Z'],
    ['m', 'M17 22C12 16 22 12 17 4H22C28 12 17 16 22 22ZM32 22C27 16 37 12 32 4H37C43 12 32 16 37 22Z'],
    ['k', 'M33 33C39 36 39 46 32 50C26 53 19 50 19 44C19 37 27 30 33 33Z'],
  ],
  // Coastal Timber Co. : un pin au bord de l'eau.
  coastal: ['#2c6a3f',
    ['m', 'M32 1L44 17H38L50 31H42L55 46H9L22 31H14L26 17H20Z'],
    ['s', 'M28 46H36V54H28Z'],
    ['m', 'M3 57C8 52 13 52 17.5 57C22 62 27 62 32 57C37 52 42 52 46.5 57C51 62 56 62 61 57V60C56 65 51 65 46.5 60C42 55 37 55 32 60C27 65 22 65 17.5 60C13 55 8 55 3 60Z'],
  ],
  // Bois Tropicaux Réunis : trois billes de bois réunies.
  btr: ['#87562a',
    ['m', 'M16.5 18a15.5 15.5 0 1 0 31 0a15.5 15.5 0 1 0 -31 0ZM0.5 46a15.5 15.5 0 1 0 31 0a15.5 15.5 0 1 0 -31 0ZM32.5 46a15.5 15.5 0 1 0 31 0a15.5 15.5 0 1 0 -31 0Z'],
    ['k', 'M21.5 18a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0 -21 0ZM5.5 46a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0 -21 0ZM37.5 46a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0 -21 0Z'],
    ['m', 'M24.5 18a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0ZM8.5 46a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0ZM40.5 46a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0Z'],
    ['k', 'M29 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM13 46a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM45 46a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z'],
  ],
  // Les associations de l'aide d'urgence (data/clients.js ASSOCIATIONS).
  // Fondation Bouée de Secours : une bouée.
  bouee: ['#c4472e',
    ['m', 'M2 32a30 30 0 1 0 60 0a30 30 0 1 0 -60 0Z'],
    ['k', 'M19 32a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z'],
    ['k', 'M7.5 14.6L14.6 7.5L25.2 18.1L18.1 25.2ZM49.4 7.5L56.5 14.6L45.9 25.2L38.8 18.1ZM56.5 49.4L49.4 56.5L38.8 45.9L45.9 38.8ZM14.6 56.5L7.5 49.4L18.1 38.8L25.2 45.9Z'],
  ],
  // Les Amarres Solidaires : une bitte où deux bateaux s'amarrent ensemble.
  amarres: ['#256b70',
    ['m', 'M13 14C13 5 51 5 51 14C51 20 45 22 43 22V52H53V61H11V52H21V22C19 22 13 20 13 14Z'],
    ['k', 'M21 27H43V29.5H21ZM21 36H43V38.5H21ZM21 45H43V47.5H21Z'],
    ['s', 'M1 25L21 29.5V36L1 31.5ZM63 34L43 38.5V45L63 40.5Z'],
  ],
  // Escales sans frontières : un cœur qui arrive par la mer.
  escales: ['#3c57a0',
    ['m', 'M32 35C16 25 11 17 14 9C18 0 29 1 32 10C35 1 46 0 50 9C53 17 48 25 32 35Z'],
    ['m', 'M4 39H60L53 53H11Z'],
    ['s', 'M3 58C8 53 13 53 17.5 58C22 63 27 63 32 58C37 53 42 53 46.5 58C51 63 56 63 61 58V61C56 66 51 66 46.5 61C42 56 37 56 32 61C27 66 22 66 17.5 61C13 56 8 56 3 61Z'],
  ],
  // Les Jardiniers du corail : une branche de corail replantée.
  corail: ['#c65a72',
    ['m', 'M27 56L28 40L15 31C8 27 5 15 11 14C17 13 15 22 20 25L28 30L25 9C25 1 36 1 36 9L36 27L44 20C47 16 44 5 51 5C58 5 57 17 53 23L47 29L54 29C61 28 62 37 55 37L44 37L37 43L38 56Z'],
    ['s', 'M10 62C12 52 52 52 54 62Z'],
  ],
};

function plate([field, ...parts]) {
  const color = { m: CREAM, s: SHADE, l: '#ffffff', k: field };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="96" height="96"><rect x="1.5" y="1.5" width="61" height="61" rx="13" fill="${field}" stroke="${INK}" stroke-width="3"/>`
    + '<path d="M4 46C20 40 44 52 60 44V50A11 11 0 0 1 49 61H15A11 11 0 0 1 4 50Z" opacity=".13"/><g transform="translate(7.04 7.04) scale(.78)">'
    + `${parts.map(([c, d]) => `<path d="${d}" fill="${color[c] ?? c}"/>`).join('')}</g></svg>`;
}
// Une adresse par chargeur, gardée toute la partie (une petite image chacun) ; null pour un chargeur sans logo.
const urls = new Map();
export function shipperLogo(id) {
  if (!LOGOS[id]) return null;
  if (!urls.has(id)) urls.set(id, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(plate(LOGOS[id]))}`);
  return h('img.shipper-logo', { src: urls.get(id), alt: '', draggable: 'false' });
}
