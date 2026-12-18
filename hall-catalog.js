// Stable condition key, rarity (uppercase hides the trophy), names, jokes,
// bilingual evidence and a miniature engraving in a 24-unit viewBox.
export const categories = [
 ['Journal','Diario'],['Calendar','Calendario'],['Geography','Geografía'],
 ['Guided sessions','Meditaciones'],['Quick exercises','Ejercicios'],['Soundscapes','Ambientes'],
 ['Words of Shitdom','Palabras de Shitdom'],['Gallery','Galería'],['Exploration','Exploración'],
 ['Oddities','Rarezas'],['Easter eggs','Huevos de pascua'],['Improbable pairs','Parejas improbables']
];
export const tiers = [['Common','Común'],['Uncommon','Poco común'],['Rare','Raro'],['Epic','Épico'],['Legendary','Legendario']];
const rows = `
journal:1|c|The First Drop|La primera entrega|The archive opens with a splash.|Se inaugura el archivo por todo lo alto.|Log one bowel movement.|Registra una deposición.|M12 2Q-4 21 12 22Q28 21 12 2M8 14q0 4 4 4
journal:10|c|A Short Anthology|Antología breve|Ten volumes. One sitting per volume.|Diez tomos. Cada uno se lee de una sentada.|10 lifetime bowel logs.|10 deposiciones registradas en total.|M4 3h12v17H4zM8 3v17M11 8h3M20 6v15
journal:50|u|Certified Shitter|Cagante colegiado|The stamp is still damp.|El sello aún está húmedo.|50 lifetime bowel logs.|50 deposiciones registradas en total.|M3 3h18v13H3zM7 7h10M7 11h5M14 13l-1 8 4-2 3 2-1-8z
journal:100|r|A Century of Shit|Cien años de suciedad|Historians dispute the first edition.|Los historiadores discuten la primera edición.|100 lifetime bowel logs.|100 deposiciones registradas en total.|M2 8l10-6 10 6zM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20
journal:250|e|Industrial Revolution|Revolución industrial|The mill runs on toast.|La fábrica funciona con tostadas.|250 lifetime bowel logs.|250 deposiciones registradas en total.|M3 21V10l6 4v-4l6 4 1-11h3l2 18zM7 17h3m4 0h3
journal:500|e|Public Enemy No. 2|Enemigo público número dos|Last seen heading south.|Último avistamiento rumbo al sur.|500 lifetime bowel logs.|500 deposiciones registradas en total.|M3 3h18v18H3zM6 10h12l-4-4h-4zM8 13h1m6 0h1M8 17h8
journal:1000|l|The Eternal Throne|El trono eterno|Empires fall. Porcelain endures.|Caen imperios. La loza perdura.|1,000 lifetime bowel logs.|1000 deposiciones registradas en total.|M6 14V3l4 4 2-5 3 5 4-4v11M3 12v5h18v-5M6 17v4m12-4v4
edit|c|Director’s Cut|Versión del director|This time the ending makes sense.|Ahora sí se entiende el final.|Save an edit to a log.|Guarda un cambio en el diario.|M4 20l1-6L17 2l5 5-12 12zM14 5l5 5M14 21h7
blank|c|Stone Face|Ni una palabra|The witness declines to elaborate.|El testigo se acoge al silencio.|A bowel log without notes.|Una deposición sin notas.|M7 3h10l3 17H4zM8 9h2m4 0h2m-6 6h4
mood|c|Weather Report|Parte meteorológico|Localised feelings, moving east.|Emociones dispersas con tendencia a remitir.|Save a mood-only entry.|Registra solo tu ánimo.|M6 16a4 4 0 0 1 0-8a6 6 0 0 1 12 1a4 4 0 1 1 0 7zM8 20h8
both|c|Exit Poll|Encuesta a pie de taza|Both voters were you.|Los dos votantes eras tú.|Record moods before and after a bowel movement.|Registra el ánimo antes y después de una deposición.|M4 11h16v10H4zM8 7l4-5 5 4-4 5M8 15h8
timed|c|Swiss Movement|Maquinaria suiza|No points for speed. Or slowness.|Sin premio por ir deprisa. Ni despacio.|Save a timed bowel log of any length.|Guarda una deposición con cronómetro de cualquier duración.|M5 13a8 8 0 1 0 16 0a8 8 0 1 0-16 0M13 13V9M10 2h6M4 5l2 2
night|C|The Night Shift|Turno de noche|The moon signs the timesheet.|La luna ficha por ti.|A bowel log dated 22:00–05:59 local time.|Una deposición de 22:00 a 05:59, hora local.|M16 3a9 9 0 1 0 5 14Q9 17 16 3
digits|R|In Numerical Order|Todo en orden|Even the clock filed a report.|Hasta el reloj presentó un informe.|A bowel log dated 12:34.|Una deposición a las 12:34.|M3 8h3v9M10 8q6-2 3 4l-3 5h5m3-9q6 2 1 5q5 3-1 4
zero|E|The Witching Hour|La hora bruja|A pumpkin has requested privacy.|Una calabaza pide intimidad.|A bowel log dated 00:00.|Una deposición a las 00:00.|M3 19h18L14 3 8 7l3 1-7 11M8 14h10
incident|R|The 4:20 Incident|El caso de las 4:20|The crisps have no alibi.|Las patatas fritas no tienen coartada.|A bowel log at 04:20 or 16:20.|Una deposición a las 04:20 o las 16:20.|M4 3h16l-2 9 2 9H4l2-9zM8 12l4-4 4 4-4 4z
newyear|U|Happy New Rear|Año nuevo, culo nuevo|A clean slate. Briefly.|Borrón y cuenta nueva. Por un rato.|A bowel log on January 1.|Una deposición el 1 de enero.|M12 2v5m0 10v5M2 12h5m10 0h5M5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4
eve|U|Silent Night|Noche de paz|The acoustics disagree.|La acústica opina otra cosa.|A bowel log on December 24.|Una deposición el 24 de diciembre.|M12 2L5 12h3l-5 6h18l-5-6h3zM12 18v4
love|U|Table for One|Mesa para uno|The candle was a practical choice.|La vela era por necesidad.|A bowel log on February 14.|Una deposición el 14 de febrero.|M12 21C-8 7 6 0 12 7C18 0 32 7 12 21
leap|E|Unbudgeted Thursday|Un día sin presupuesto|Accounting denies this day exists.|Contabilidad niega que exista este día.|A bowel log on February 29, any weekday.|Una deposición el 29 de febrero, caiga cuando caiga.|M3 6h18v15H3zM7 3v6m10-6v6M7 13h10m-5-3v7
home|c|Home Sweet Home|Como en casa|The seat knows your name.|El asiento te tutea.|Log at home.|Registra en casa.|M2 11L12 3l10 8M5 10v11h14V10M10 20v-6h4v6
work|c|Paid to Poop|Por cuenta ajena|Finally, a meeting with an outcome.|Por fin una reunión con resultados.|Log at work.|Registra en el trabajo.|M3 8h18v12H3zM9 8V4h6v4M3 13h18m-9-2v5
public|c|Public Works|Obras públicas|A small contribution to city life.|Una modesta aportación municipal.|Log in a public restroom.|Registra en un baño público.|M3 21V3h18v18M12 3v18M8 11v2m8-2v2
restaurant|u|Compliments to the Chef|Felicita al chef|The second course was private.|El segundo plato fue en privado.|Log at a restaurant or café.|Registra en un restaurante o café.|M4 3v7h6V3M7 3v18M19 3q-7 7-3 11h3zM19 14v7
school|u|Academic Excellence|Matrícula de honor|A thesis in applied gravity.|Una tesis sobre gravedad aplicada.|Log at school or university.|Registra en la escuela o universidad.|M2 9l10-5 10 5-10 5zM6 12v5q6 4 12 0v-5M21 10v8
gym|u|Leg Day|Día de pierna|The bench was oddly shaped.|El banco tenía una forma curiosa.|Log at the gym.|Registra en el gimnasio.|M3 8v8m4-11v14m0-7h10m0-7v14m4-11v8
hotel|u|Room Service|Servicio de habitaciones|One mint. Two towels. No questions.|Un bombón. Dos toallas. Ni preguntas.|Log at a hotel.|Registra en un hotel.|M3 17a9 9 0 0 1 18 0zM2 20h20M12 8V4m-2 0h4
travel|c|In Transit|En tránsito|The luggage arrived separately.|El equipaje llegó por separado.|Log while traveling.|Registra durante un viaje.|M4 7h16v13H4zM9 7V3h6v4M8 10v7m8-7v7M6 21h1m10 0h1
guest|u|Diplomatic Incident|Incidente diplomático|The ambassador asks about the fan.|El embajador pregunta por el extractor.|Log at someone else’s home.|Registra en casa ajena.|M5 22V3q4-3 8 0t8 0v10q-4 3-8 0t-8 0
outdoors|U|The Bear Was Right|El oso tenía razón|The forest declines to comment.|El bosque prefiere no hacer declaraciones.|An outdoors location in the journal.|Una deposición al aire libre.|M4 20Q1 4 21 3Q20 21 4 20L16 9
other|c|Classified|Alto secreto|We accept your version of events.|Daremos por buena tu versión.|Log with the Other location.|Registra en la ubicación «Otro».|M3 7l6-4 4 4h8v13H3zM8 12h8m-8 4h5
places:5|r|The Nomad|Vida nómada|A passport with unusual stamps.|Un pasaporte con sellos peculiares.|Use five location categories.|Usa cinco tipos de ubicación.|M4 4h16v16H4zM7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 7v10M7 12h10
places:10|e|Christopher Colon|Cristóbal Colon|Cartography takes a turn.|La cartografía da un giro intestinal.|Use ten location categories.|Usa diez tipos de ubicación.|M2 18l5 3 10-4 5 3V5l-5-3L7 6 2 3zM7 6v15m10-19v15
