// Teaching content that spans structures: systems, names, search words, groups and tours.
// What each single structure is lives in structures.js.
import {STRUCTURES} from './structures.js';

const BY_LOWER = new Map(Object.entries(STRUCTURES).map(([k, v]) => [k.toLowerCase(), v]));

// Learning systems, in the order a person meets them from the outside in.
export const SYSTEMS = [
  {key:'muscular', name:'Músculos', colour:'#b8473d',
   blurb:'El músculo esquelético representa alrededor del 40 % del peso corporal. Los músculos solo tiran, nunca empujan, por lo que trabajan en pares opuestos a través de las articulaciones.'},
  {key:'skeletal', name:'Esqueleto', colour:'#d9cdb2',
   blurb:'Un adulto tiene unos 206 huesos. Sostienen el cuerpo, protegen los órganos, almacenan calcio y fabrican células sanguíneas en su médula.'},
  {key:'cardio', name:'Corazón y vasos', colour:'#c22d2d',
   blurb:'El corazón impulsa unos 5 litros de sangre por minuto a través de las arterias (en rojo aquí) y la recoge de vuelta mediante las venas (en azul).'},
  {key:'respiratory', name:'Pulmones y vías aéreas', colour:'#e39a9a',
   blurb:'El aire baja por la tráquea hacia los bronquios ramificados y unos 480 millones de alvéolos, donde el oxígeno pasa a la sangre.'},
  {key:'digestive', name:'Digestivo', colour:'#d58a6d',
   blurb:'Un tubo de unos 8 metros de largo desde la boca hasta el recto, al que el hígado, la vesícula biliar y el páncreas añaden jugos digestivos en el camino.'},
  {key:'urinary', name:'Riñones y vejiga', colour:'#9a4a3c',
   blurb:'Los riñones filtran unos 180 litros de plasma sanguíneo al día y devuelven todo excepto 1 o 2 litros en forma de orina.'},
  {key:'nervous', name:'Cerebro y nervios', colour:'#e2bd3a',
   blurb:'El cerebro y la médula espinal, junto con los nervios que llevan sus señales a cada músculo y traen sensaciones desde cada zona de la piel.'},
  {key:'glands', name:'Glándulas e inmunidad', colour:'#c9973c',
   blurb:'Glándulas hormonales como la hipófisis y las suprarrenales, junto con el timo y el bazo, que maduran y filtran las células inmunitarias.'},
  {key:'reproductive', name:'Reproductor', colour:'#c98d82',
   blurb:'Los órganos de la reproducción, mostrados según la figura en pantalla, masculina o femenina.'},
  {key:'skin', name:'Piel', colour:'#c99a7c',
   blurb:'Piel real sobre el cuerpo. Desactívala para retirarla y dejar una silueta translúcida.'},
];

const R = (s) => new RegExp(s, 'i');
// Names: canonical English base without "left"/"right" (used internally by group/tour/quiz regexes).
export function plainName(n) {
  if (/^(left|right) (atrium|ventricle) of heart$|^right pulmonary artery$/i.test(n)) return n;  // these sides are names, not a pair
  return n.replace(/^(left|right) /i, '').replace(/ of (left|right) /i, ' of ');
}
// Spanish display name for any structure.
export function displayName(n) {
  const s = plainName(n);
  const hit = STRUCTURES[s] || BY_LOWER.get(s.toLowerCase());
  if (hit?.name) return hit.name;
  const v = s.match(/^([CTL])(\d{1,2})$/);
  if (v) return `Vértebra ${{C: 'cervical', T: 'torácica', L: 'lumbar'}[v[1]]} ${v[1]}${v[2]}`;
  const out = s.replace(/^rib(\d+)$/i, 'Costilla $1').replace(/^cartilage(\d+)$/i, 'Cartílago costal $1')
    .replace(/^discs$/i, 'Discos intervertebrales').replace(/^adrenal$/i, 'Glándula suprarrenal').replace(/^thyroid$/i, 'Glándula tiroides');
  return out.charAt(0).toUpperCase() + out.slice(1);
}

// Everyday Spanish (and common) words people search with, mapped to anatomical names.
export const SYNONYMS = [
  ['rotula','patella'],['rodilla','patella'],['codo','humerus'],['muslo','femur'],['brazo','humerus'],['pierna','tibia'],
  ['pecho','pectoralis major'],['panza','stomach'],['barriga','stomach'],['vientre','stomach'],['cuello','sternocleidomastoid'],
  ['espalda','erector spinae'],['voz','larynx'],['trasero','gluteus maximus'],['cola','gluteus maximus'],['nalga','gluteus maximus'],['gluteo','gluteus'],
  ['clavicula','clavicle'],['omoplato','scapula'],['paleta','scapula'],['espinilla','tibia'],['canilla','tibia'],['hueso del muslo','femur'],
  ['esternon','sternum'],['mandibula','mandible'],['quijada','mandible'],['pomulo','zygomatic'],['craneo','skull'],['calavera','skull'],
  ['gemelo','gastrocnemius'],['pantorrilla','gastrocnemius'],['aquiles','calcaneal tendon'],['talon','calcaneus'],
  ['abdominales','rectus abdominis'],['abdomen','rectus abdominis'],['pectorales','pectoralis major'],['dorsal','latissimus dorsi'],
  ['trapecio','trapezius'],['pulgar','thenar muscles'],['cuadriceps','quadriceps'],['isquiotibiales','hamstrings'],
  ['biceps','biceps brachii'],['triceps','triceps brachii'],['hombro','deltoid'],['traquea','trachea'],
  ['esofago','esophagus'],['garganta','pharynx'],['nuez de adan','larynx'],['cuerdas vocales','vocal folds'],
  ['coxis','coccyx'],['rabadilla','coccyx'],['saliva','salivary'],['olfato','olfactory nerve'],['oido','vestibulocochlear nerve'],
  ['audicion','vestibulocochlear nerve'],['analisis de sangre','median cubital vein'],['valvula cardiaca','valve'],
  ['camara','of heart'],['paperas','parotid gland'],['calculo biliar','bile duct'],['vesicula','gallbladder'],
  ['intestino delgado','small intestine'],['intestino grueso','large intestine'],['tripa','small intestine'],['colon','large intestine'],
  ['columna','vertebra'],['espina dorsal','vertebra'],['vertebra','vertebra'],['costillas','rib'],['costilla','rib'],
  ['diente','teeth'],['dientes','teeth'],['muela','teeth'],['memoria','hippocampus'],
  ['matriz','uterus'],['utero','uterus'],['ovario','ovary'],['ovarios','ovary'],['trompas','fallopian tube'],['trompa de falopio','fallopian tube'],
  ['bartolino','greater vestibular gland'],['labios','labium'],['vulva','vulva'],['testiculo','testis'],['testiculos','testis'],
  ['conducto deferente','deferent duct'],['escroto','testis'],['parkinson','substantia nigra'],
  ['color de ojos','iris'],['nervio cubital','ulnar nerve'],['ciatica','sciatic nerve'],['ciatico','sciatic nerve'],
  ['pulso','radial artery'],['tunel carpiano','median nerve'],['varices','great saphenous vein'],
  ['nervio','nerve'],['arteria','artery'],['vena','vein'],['equilibrio','cerebellum'],['vision','occipital lobe'],
  ['ojo','eye'],['globo ocular','eye'],['arteria principal','aorta'],['yugular','internal jugular vein'],
  ['carotida','common carotid artery'],['corazon','wall of heart'],['pulmon','lung'],['pulmones','lung'],
  ['cerebro','cerebrum'],['cadera','hip bone'],['pelvis','hip bone'],['muneca','scaphoid'],['tobillo','talus'],
  ['higado','liver'],['rinon','kidney'],['rinones','kidney'],['bazo','spleen'],['pancreas','pancreas'],
  ['tiroides','thyroid'],['hipofisis','pituitary'],['pituitaria','pituitary'],['suprarrenal','adrenal'],
  ['vejiga','bladder'],['prostata','prostate'],['lengua','tongue'],['piel','skin'],
];

// cut: the axis (0 x, 2 z) a group can be cut open along.
// Groups: a whole made of several structures. A part is in a group when its canonical name matches `re`.
export const GROUPS = [
  {name:'Corazón', cut:2, re:R('of heart$|wall of heart|valve|papillary|coronary|cardiac vein|coronary sinus|great cardiac|middle cardiac|posterior veins of left ventricle|septal branches|^heart$|aorta root|pulmonary trunk'),
    note: 'Una bomba muscular del tamaño de un puño, de unos 300 g, que late alrededor de 100 000 veces al día. Su lado derecho envía sangre a los pulmones; su lado izquierdo, más grueso, la impulsa al resto del cuerpo.'},
  {name:'Pulmones', re:R('lung'),
    note: 'El pulmón derecho tiene tres lóbulos y el izquierdo dos, para dejar espacio al corazón. Juntos pueden contener unos 6 litros de aire, aunque una respiración tranquila mueve solo medio litro.'},
  {name:'Vías respiratorias', re:R('^trachea$|^bronch|^larynx$|^epiglottis$|^vocal folds$|^pharynx$|of larynx$'),
    note: 'El recorrido del aire desde la garganta hasta los pulmones: laringe, tráquea y los dos bronquios principales, mantenidos abiertos por anillos de cartílago.'},
  {name:'Válvulas cardíacas', re:R('valve$'),
    note: 'Cuatro válvulas unidireccionales: tricúspide y mitral entre aurículas y ventrículos, pulmonar y aórtica en las salidas. Juntas se abren y cierran unas 100 000 veces al día.'},
  {name:'Aparato reproductor masculino', sex:'male', re:R('penis|testis|epididym|deferent|seminal|prostate|^urethra$'),
    note: 'Los testículos, que producen espermatozoides y testosterona; el epidídimo y el conducto deferente, que los almacenan y transportan; las glándulas que añaden líquido; y el pene.'},
  {name:'Aparato reproductor femenino', sex:'female', re:R('^uterus$|^cervix of uterus$|^uterine cavity$|^cervical canal$|^vagina$|^ovary$|fallopian|fimbriae'),
    note: 'Los ovarios, que guardan y liberan óvulos y producen hormonas; las trompas de Falopio, donde ocurre la fecundación; el útero, donde crece el embarazo; y el cuello uterino y la vagina.'},
  {name:'Vulva', sex:'female', re:R('mons pubis|labium|clitoris|vestibule of vagina|^hymen$|bulb of vestibule|vestibular gland|paraurethral'),
    note: 'Los genitales externos femeninos: el monte de Venus, los labios, el clítoris y el vestíbulo alrededor de las aberturas de la uretra y la vagina.'},
  {name:'Ligamentos del útero', sex:'female', re:R('ligament of uterus|ovarian ligament|suspensory ligament of ovary|uterosacral|cardinal ligament'),
    note: 'Bandas y pliegues que sostienen el útero, las trompas y los ovarios en su sitio mientras permiten que el útero crezca muchas veces su tamaño durante el embarazo.'},
  {name:'Periné', sex:'female', re:R('perineal|ischiocavernosus|bulbospongiosus'),
    note: 'La región con forma de rombo entre los muslos, cerrada por una capa de pequeños músculos que convergen en el cuerpo perineal.'},
  {name:'Mama', sex:'female', re:R('^breast gland$|^lactiferous ducts$'),
    note: 'Tejido glandular y conductos en un lecho de grasa sobre los músculos del pecho. Cambia durante la pubertad, el ciclo menstrual, el embarazo y la menopausia.'},
  {name:'Vasos uterinos y ováricos', sex:'female', re:R('^(uterine|ovarian) (artery|vein)$'),
    note: 'Las arterias y venas que irrigan el útero y los ovarios. Las ováricas nacen muy arriba en el abdomen, un recordatorio de que los ovarios comienzan a formarse cerca de los riñones.'},
  {name:'Laringe', re:R('^larynx$|^epiglottis$|^vocal folds$|of larynx$'),
    note: 'La laringe con su epiglotis y cuerdas vocales: una válvula que protege la vía aérea al tragar y produce sonido al hablar.'},
  {name:'Rombencéfalo', sys:'nervous', re:R('^cerebellum$|vermis|flocculus|dentate|^pons$|^brainstem$|medullary pyramid|inferior olive|middle cerebellar peduncle|^fourth ventricle$'),
    note: 'El cerebelo, el puente y el bulbo raquídeo, que controlan el equilibrio, la coordinación, la respiración y el ritmo cardíaco, y transmiten todo lo que pasa entre el cerebro y el cuerpo.'},
  {name:'Mesencéfalo', sys:'nervous', re:R('cerebral peduncle|colliculus|red nucleus|substantia nigra|cerebral aqueduct'),
    note: 'La corta parte superior del tronco encefálico, con centros reflejos para la vista y el oído y las neuronas productoras de dopamina de la sustancia negra.'},
  {name:'Ojo', oneSide:true, re:R('^eye$|^cornea$|^iris$|^pupil$|^lens$|^ciliary body$|^retina$'),
    note: 'Mide unos 24 mm de diámetro. La córnea y el cristalino enfocan la luz sobre la retina, que contiene unos 120 millones de bastones y 6 millones de conos.'},
  {name:'Músculos del ojo', oneSide:true, re:R('^(superior|inferior|lateral|medial) (rectus|oblique)$'),
    note: 'Seis pequeños músculos para cada ojo, que lo orientan con precisión de fracciones de grado para que ambos miren al mismo punto.'},
  {name:'Oído', oneSide:true, re:R('^eardrum$|^malleus$|^incus$|^stapes$|^cochlea$|^semicircular canals$'),
    note: 'Las piezas esenciales de la audición y el equilibrio, ocultas en el hueso temporal. Tres huesecillos diminutos llevan el sonido del tímpano a la cóclea; los conductos semicirculares detectan el movimiento de la cabeza.'},
  {name:'Médula espinal y raíces', sys:'nervous', re:R('^spinal cord$|rootlets|filum terminale|cauda equina|spinal nerve roots'),
    note: 'La médula espinal, de unos 45 cm de largo, y las raíces y raicillas que la conectan con 31 pares de nervios espinales.'},
  {name:'Vía biliar', re:R('^gallbladder$|cystic duct|^bile duct$|pancreatic duct|major papilla'),
    note: 'Los conductos que llevan la bilis desde el hígado y la vesícula biliar, y los jugos desde el páncreas, hasta el duodeno.'},
  {name:'Colon y ciego', re:R('^large intestine$|^caecum$|taeniae|epiploic|ileocaecal|^appendix$'),
    note: 'El intestino grueso desde el ciego, donde desemboca el intestino delgado, rodeando el abdomen hasta llegar al recto.'},
  {name:'Glándulas salivales', re:R('^(parotid|submandibular|sublingual) gland$'),
    note: 'Tres pares de glándulas mayores —parótida, submandibular y sublingual— que producen alrededor de un litro de saliva al día para humedecer, saborear y empezar a digerir los alimentos.'},
  {name:'Pares craneales', kind:'nerve', re:R('^(olfactory|optic|oculomotor|trochlear|trigeminal|abducens|facial|vestibulocochlear|glossopharyngeal|vagus|accessory|hypoglossal) nerve$'),
    note: 'Doce pares de nervios que salen directamente del encéfalo en lugar de la médula espinal. Llevan el olfato, la vista, el oído, el gusto y los movimientos de los ojos, la cara y la lengua; el vago desciende hasta las vísceras.'},
  {name:'Ganglios basales', re:R('^(caudate nucleus|putamen|globus pallidus)$'),
    note: 'Núcleos profundos en cada hemisferio que seleccionan qué movimiento iniciar y lo suavizan una vez en marcha. Las enfermedades de Parkinson y Huntington comienzan aquí.'},
  {name:'Circuito de la memoria', re:R('^(hippocampus|fornix|mammillary bodies|amygdala)$'),
    note: 'El hipocampo, la amígdala, el fórnix y los cuerpos mamilares: un circuito que transforma experiencias en recuerdos duraderos y los asocia con emociones.'},
  {name:'Ventrículos cerebrales', sys:'nervous', re:R('ventricle$|cerebral aqueduct'),
    note: 'Cavidades llenas de líquido dentro del encéfalo. El líquido cefalorraquídeo que se produce aquí amortigua el cerebro, que flota en él.'},
  {name:'Arterias del cerebro', kind:'artery', re:R('cerebral arter|basilar|vertebral artery|internal carotid'),
    note: 'El cerebro consume una quinta parte del oxígeno corporal con solo el 2 % del peso. Dos arterias carótidas y dos vertebrales lo irrigan, unidas en un anillo en la base para que una obstrucción no lo deje sin sangre.'},
  {name:'Arterias de la cara y el cuero cabelludo', kind:'artery', re:R('^(facial|lingual|occipital|maxillary|posterior auricular|superficial temporal|superior thyroid) artery$|external carotid'),
    note: 'Ramas de la carótida externa. La cara y el cuero cabelludo están tan bien irrigados que los cortes pequeños allí sangran mucho y cicatrizan rápido.'},
  {name:'Encéfalo', cut:0, sys:'nervous', re:R('^cerebrum$|vermis|flocculus|dentate|pyramid|olive|red nucleus|nigra|subthalamic|interthalamic|olfactory bulb|^cerebellum$|^brainstem$|cerebell|brainstem|gyr|lobe|thalam|hippocamp|amygdala|putamen|caudate|pallidus|pons|medulla|midbrain|commissure|fornix|insula|callosum|capsule|colliculus|geniculate|septum|choroid|habenula|mammillary|tuber|lamina|aqueduct|foramen|stria|lobule|white matter|peduncle|fossa|ventricle|hypothal|pineal'),
    note: 'Pesa alrededor de 1,4 kg y usa una quinta parte de la energía del cuerpo. El cerebro piensa y siente, el cerebelo coordina el movimiento y el tronco encefálico mantiene la respiración.'},
  {name:'Intestinos', re:R('intestine|^duodenum$|^jejunum$|ileum$|^colon$|^appendix$|^rectum$|^caecum$|taeniae|epiploic|ileocaecal'),
    note: 'Unos 7,5 metros de tubo digestivo en total: el intestino delgado absorbe los nutrientes y el intestino grueso recupera el agua.'},
  {name:'Cráneo', re:R('^skull$|^mandible$|^teeth$|^(frontal|parietal|occipital|temporal|sphenoid|zygomatic) bone|^maxilla$'),
    note: '22 huesos encajados entre sí mediante uniones onduladas llamadas suturas, que protegen el cerebro y alojan los ojos, los oídos y los dientes.'},
  {name:'Columna vertebral', sys:'skeletal', re:R('^[CTL]\\d{1,2}$|vertebra|^atlas$|^axis$|^sacrum$|^coccyx|^discs$|intervertebral'),
    note: '33 vértebras: 7 en el cuello, 12 en el tórax, 5 en la zona lumbar, más el sacro y el coxis fusionados. Sus curvas en forma de S actúan como un resorte.'},
  {name:'Caja torácica', re:R('^rib ?\\d+$|\\brib$|cartilage ?\\d+$|costal cartilage|^sternum$|manubrium|xiphoid'),
    note: '12 pares de costillas, el esternón y el cartílago entre ellos: una jaula flexible que protege el corazón y los pulmones y se expande con cada respiración.'},
  {name:'Pelvis', re:R('hip bone|^sacrum$|pubic symphysis'),
    note: 'Una cuenca ósea que transmite el peso de la parte superior del cuerpo hacia las piernas y acuna la vejiga, el intestino y los órganos reproductores.'},
  {name:'Huesos del brazo', re:R('^humerus$|^radius$|^ulna$|hand bones'),
    note: 'El húmero en el brazo, el radio y el cúbito en el antebrazo, y 27 huesos pequeños en cada mano.'},
  {name:'Huesos de la pierna', re:R('^femur$|^patella$|^tibia$|^fibula$|foot bones'),
    note: 'El fémur, la rótula, la tibia y el peroné, más 26 huesos en cada pie. Diseñados para soportar carga: sostienen todo tu peso en cada paso.'},
  {name:'Cuádriceps', re:R('rectus femoris|vastus|quadriceps tendon'),
    note: 'Cuatro músculos en la parte anterior del muslo que extienden la rodilla. En conjunto forman el grupo muscular más potente del cuerpo.'},
  {name:'Músculos de la pantorrilla', re:R('gastrocnemius|soleus|plantaris|calcaneal tendon'),
    note: 'El gastrocnemio y el sóleo, unidos en el tendón de Aquiles. Elevan el talón en cada paso y ayudan a impulsar la sangre de vuelta hacia arriba.'},
  {name:'Pared abdominal', re:R('rectus abdominis|external oblique|internal oblique|transversus abdominis'),
    note: 'Capas de músculo que sujetan los órganos internos, flexionan y rotan el tronco y estabilizan el cuerpo al levantar peso, toser o empujar.'},
  {name:'Manguito rotador', re:R('supraspinatus|infraspinatus|teres minor|subscapularis'),
    note: 'Cuatro músculos que mantienen la cabeza del húmero dentro de su cavidad poco profunda, dando al hombro el mayor rango de movimiento de todas las articulaciones.'},
  {name:'Músculos de la masticación', re:R('masseter|temporalis|pterygoid'),
    note: 'El masetero y el temporal cierran la mandíbula. Juntos pueden morder con una fuerza cercana a 70 kg en los molares.'},
  {name:'Riñones', re:R('kidney'),
    note: 'Dos filtros con forma de frijol, de unos 11 cm cada uno, alojados contra la musculatura de la espalda bajo las costillas inferiores. Juntos limpian todo el plasma sanguíneo unas 60 veces al día.'},
  {name:'Grandes vasos', sys:'cardio', re:R('aorta|vena cava|pulmonary (trunk|arter|vein)|brachiocephalic trunk'),
    note: 'Las grandes arterias y venas conectadas al corazón, que llevan la sangre hacia los pulmones y el cuerpo y la traen de vuelta.'},
  {name:'Aorta', re:R('aorta'),
    note: 'La arteria principal del cuerpo, de unos 2,5 cm de diámetro al salir del corazón. Se arquea sobre él, desciende junto a la columna y se divide en dos a la altura del ombligo.'},
  {name:'Arterias carótidas', re:R('carotid'),
    note: 'Las principales arterias del cuello. Cada carótida común se divide a la altura de la laringe en una rama interna para el cerebro y una externa para la cara.'},
  {name:'Arterias del brazo', kind:'artery', re:R('^(axillary|brachial|radial|ulnar) artery$|palmar arches'),
    note: 'Una sola arteria recorre todo el brazo cambiando de nombre: subclavia, axilar, braquial y luego radial y cubital en el antebrazo, uniéndose de nuevo en la palma.'},
  {name:'Arterias de la pierna', kind:'artery', re:R('^(femoral|popliteal|anterior tibial|posterior tibial|fibular) artery$|dorsalis pedis'),
    note: 'La arteria femoral baja por el muslo, se convierte en poplítea detrás de la rodilla y luego se divide en tres arterias para la pierna y el pie.'},
  {name:'Venas del brazo', kind:'vein', re:R('^(axillary|cephalic|basilic|median cubital|median antebrachial) vein$|^(brachial|radial|ulnar) veins$'),
    note: 'Venas superficiales visibles (cefálica, basílica, mediana cubital) y venas profundas que corren en pares junto a las arterias.'},
  {name:'Venas de la pierna', kind:'vein', re:R('^(femoral|popliteal) vein$|saphenous|deep leg veins|dorsal venous arch'),
    note: 'Las venas profundas devuelven la mayor parte de la sangre comprimidas por los músculos de la pantorrilla; las superficiales, como la safena magna, drenan la piel. Válvulas unidireccionales evitan que retroceda.'},
  {name:'Nervios del brazo', kind:'nerve', re:R('brachial plexus|^(axillary|musculocutaneous|radial|median|ulnar) nerve$'),
    note: 'Cinco nervios principales que nacen del plexo braquial: axilar, musculocutáneo, radial, mediano y cubital, cada uno a cargo de sus propios músculos y zona de piel.'},
  {name:'Nervios de la pierna', kind:'nerve', re:R('^(femoral|obturator|sciatic|tibial|common fibular|deep fibular|superficial fibular|lateral femoral cutaneous|posterior femoral cutaneous|superior gluteal|inferior gluteal) nerve$'),
    note: 'Nacen de la parte baja de la columna a través de los plexos lumbar y sacro: el nervio femoral va a la cara anterior del muslo, el ciático desciende por detrás y sus ramas llegan a la pierna y el pie.'},
  {name:'Isquiotibiales', re:R('biceps femoris|semitendinosus'),
    note: 'Tres músculos en la parte posterior del muslo que flexionan la rodilla y extienden la cadera hacia atrás. Suelen distenderse al correr a máxima velocidad.'},
  {name:'Músculos de la cara interna del muslo', re:R('^adductor (longus|brevis|magnus)$|^gracilis$|^pectineus$'),
    note: 'Los aductores, el grácil y el pectíneo acercan las piernas entre sí y estabilizan la pelvis al caminar.'},
  {name:'Músculos de la cara', re:R('^(frontalis|occipitalis|procerus|nasalis|risorius|mentalis|buccinator|platysma)$|orbicularis|levator labii|zygomaticus|depressor|epicranial'),
    note: 'Más de 20 músculos pequeños insertados en la piel en lugar de mover articulaciones. Crean cada expresión y cierran los ojos y la boca; todos están gobernados por el nervio facial.'},
  {name:'Músculos de la mano', oneSide:true, re:R('thenar|lumbricals|adductor pollicis|dorsal interossei'),
    note: 'Los pequeños músculos dentro de la mano: las eminencias del pulgar y del meñique, los lumbricales y los interóseos, que permiten movimientos finos y precisos.'},
];

// Guided tours. Each stop names structures by canonical regex pattern (`match`).
export const TOURS = [
  {name:'Sigue una comida', blurb:'Desde los labios hasta el intestino grueso.', stops:[
    {match:'^teeth$|^tongue$|mouth|labial|gingiva|salivary|parotid|submandibular|sublingual', title:'La boca', text:'Los dientes cortan y trituran, la lengua forma el bolo alimenticio y la saliva empieza a digerir el almidón antes de tragar.'},
    {match:'^epiglottis$|^pharynx$', title:'La deglución', text:'La lengua empuja la comida hacia la garganta y la epiglotis se pliega sobre la tráquea para que tome el camino correcto.'},
    {match:'^esophagus$|^oesophagus$', title:'El esófago', text:'Una onda muscular transporta cada bocado por detrás del corazón hasta el estómago en unos ocho segundos.'},
    {match:'^stomach$', title:'El estómago', text:'El ácido y los movimientos musculares convierten la comida en un líquido espeso durante dos a cuatro horas, liberándolo poco a poco.'},
    {match:'^liver$|gallbladder|pancrea', title:'Hígado, vesícula y páncreas', text:'La bilis del hígado y la vesícula emulsiona las grasas; el páncreas aporta las enzimas que realizan la mayor parte de la digestión.'},
    {match:'^duodenum$|^jejunum$|^ileum$|^small intestine$', title:'Intestino delgado', text:'Mide unos 6 metros. Su mucosa plegada absorbe casi todos los nutrientes, empezando en el duodeno donde llegan los jugos digestivos.'},
    {match:'^colon$|^caecum$|appendix|^large intestine$', title:'Intestino grueso', text:'Aquí se recupera el agua hacia el organismo mientras las bacterias intestinales fermentan lo que queda. Esta etapa dura un día o más.'},
    {match:'^rectum$', title:'El recto', text:'Los receptores de estiramiento avisan cuando se llena. Tiempo total desde la comida hasta la salida: normalmente entre uno y tres días.'},
  ]},
  {name:'El circuito de la sangre', blurb:'Un viaje por el doble circuito.', stops:[
    {match:'wall of heart|^heart$|of heart$', title:'El corazón', text:'Dos bombas una al lado de la otra, cada una con una aurícula arriba y un ventrículo abajo. La sangre del cuerpo entra por el lado derecho; la de los pulmones, por el izquierdo.'},
    {match:'valve$', title:'Cuatro válvulas', text:'Válvulas unidireccionales a la salida de cada cámara mantienen la sangre avanzando. Su cierre produce el «lub-dub» que se escucha con el estetoscopio.'},
    {match:'pulmonary artery|pulmonary trunk', title:'Hacia los pulmones', text:'El ventrículo derecho impulsa la sangre pobre en oxígeno hacia el tronco pulmonar, a baja presión, rumbo a los pulmones.'},
    {match:'lung', title:'A través de los pulmones', text:'La sangre pasa por capilares tan estrechos que los glóbulos rojos van en fila india, intercambiando dióxido de carbono por oxígeno en menos de un segundo.'},
    {match:'pulmonary vein', title:'De vuelta al corazón', text:'La sangre rica en oxígeno regresa por las venas pulmonares hasta la aurícula izquierda.'},
    {match:'ascending aorta|arch of aorta|aorta root|common carotid', title:'Hacia todo el cuerpo', text:'El ventrículo izquierdo se contrae con la fuerza necesaria para llevar sangre hasta el cerebro. La aorta la distribuye a cada órgano.'},
    {match:'coronary', title:'Nutriendo al propio corazón', text:'Las primerísimas ramas regresan de inmediato al propio músculo cardíaco: son las arterias coronarias.'},
    {match:'descending aorta|thoracic aorta|abdominal aorta|renal artery|celiac|mesenteric artery', title:'Bajando por la aorta', text:'Se desprenden ramas hacia el intestino y los riñones. Solo los riñones reciben una quinta parte de todo el flujo.'},
    {match:'vena cava', title:'Regreso a casa', text:'La sangre ya utilizada vuelve por las venas cavas a la aurícula derecha. En reposo, un circuito completo tarda alrededor de un minuto.'},
  ]},
  {name:'Respira hondo', blurb:'Qué se mueve y adónde va el aire.', stops:[
    {match:'^diaphragm$', title:'El diafragma desciende', text:'La inspiración comienza aquí: la cúpula muscular se contrae y se aplana, reduciendo la presión dentro del tórax.'},
    {match:'external intercostal|^rib ?\\d+$|\\brib$', title:'Las costillas se elevan', text:'Los músculos entre las costillas las elevan y abren hacia afuera como asas de cubo, ensanchando aún más el tórax.'},
    {match:'^vocal folds$|^larynx$', title:'Por la laringe', text:'El aire pasa entre las cuerdas vocales en la laringe. Ciérralas y contienes la respiración; déjalas vibrar y produces la voz.'},
    {match:'^trachea$', title:'Bajando por la tráquea', text:'El aire desciende por la tráquea, calentándose y humedeciéndose en el camino, mientras sus anillos de cartílago la mantienen abierta.'},
    {match:'bronch', title:'Hacia los bronquios', text:'La vía aérea se ramifica unas 23 veces, desde los dos bronquios principales hasta conductos más finos que un cabello.'},
    {match:'lung', title:'Los pulmones se llenan', text:'Una respiración tranquila mueve alrededor de medio litro. La espiración es mayormente pasiva: los pulmones simplemente recuperan su forma.'},
    {match:'scalenus|sternocleidomastoid', title:'Cuando necesitas más aire', text:'Durante el ejercicio intenso se suman los músculos del cuello, elevando la parte superior de la caja torácica para inhalar más.'},
  ]},
  {name:'Levantarse de una silla', blurb:'Los músculos que elevan tu peso.', view:'side', stops:[
    {match:'gluteus maximus', title:'Primero las caderas', text:'El glúteo mayor, el músculo más grande del cuerpo, extiende la cadera y eleva el tronco sobre los pies.'},
    {match:'rectus femoris|vastus', title:'Luego las rodillas', text:'El cuádriceps extiende la rodilla. La rótula actúa como una polea que aumenta su palanca en alrededor de un tercio.'},
    {match:'biceps femoris|semitendinosus|semimembranosus|^hamstrings$', title:'Los isquiotibiales estabilizan', text:'Aunque flexionan la rodilla, aquí ayudan a extender la cadera trabajando junto con los glúteos.'},
    {match:'gastrocnemius|soleus|calcaneal tendon', title:'Los tobillos sostienen', text:'Los músculos de la pantorrilla evitan que te inclines hacia adelante una vez que estás de pie.'},
    {match:'^femur$|^tibia$|^patella$', title:'Las palancas', text:'El fémur y la tibia soportan la carga. De pie, cada rodilla carga aproximadamente la mitad de tu peso; al subir escaleras, unas tres veces eso.'},
  ]},
  {name:'Del cerebro al cuerpo', blurb:'Cómo una decisión se vuelve movimiento.', stops:[
    {match:'^cerebrum$|precentral gyrus', title:'La decisión', text:'Una franja de corteza en la parte superior del cerebro, la corteza motora, envía la orden. El hemisferio izquierdo mueve el lado derecho del cuerpo.'},
    {match:'^cerebellum$', title:'El ajuste fino', text:'El cerebelo compara lo que querías hacer con lo que estás haciendo y lo corrige muchas veces por segundo.'},
    {match:'medullary pyramid|medulla oblongata', title:'El cruce', text:'Las fibras motoras descienden por las pirámides del bulbo raquídeo y en su extremo inferior la mayoría cruza al lado contrario. Por eso cada hemisferio controla la mitad opuesta del cuerpo.'},
    {match:'^spinal cord$', title:'El cable principal', text:'La señal desciende por la médula espinal hasta a 100 metros por segundo y sale de ella en la parte baja del cuello.'},
    {match:'brachial plexus|spinal nerve roots', title:'La caja de conexiones', text:'Las raíces nerviosas del cuello se entrelazan en el plexo braquial y se reorganizan en los nervios del brazo.'},
    {match:'musculocutaneous nerve', title:'El nervio', text:'El nervio musculocutáneo lleva la orden hacia la parte anterior del brazo.'},
    {match:'biceps brachii|brachialis', title:'El músculo', text:'Al llegar al músculo, el nervio libera un mensajero químico y miles de fibras se contraen juntas. Del cerebro al bíceps tarda una quincuagésima parte de segundo.'},
  ]},
  {name:'El viaje de un óvulo', sex:'female', blurb:'Del ovario al útero y hacia afuera.', stops:[
    {match:'^ovary$', title:'Liberado', text:'Aproximadamente una vez al mes un folículo de un ovario se rompe y libera un solo óvulo, hacia la mitad del ciclo.'},
    {match:'fimbriae', title:'Captado', text:'El extremo con flecos de la trompa de Falopio barre sobre el ovario y atrae el óvulo hacia su interior.'},
    {match:'^fallopian tube$', title:'Encuentro', text:'Si hay espermatozoides presentes, la fecundación suele ocurrir aquí, en la parte externa de la trompa. El óvulo puede ser fecundado solo durante alrededor de un día.'},
    {match:'^uterus$|^uterine cavity$', title:'Implantación', text:'Unos días después el embrión se implanta en el revestimiento engrosado del útero. Si no llega ninguno, ese revestimiento se desprende como menstruación.'},
    {match:'^cervix of uterus$|^cervical canal$|^vagina$', title:'La salida', text:'El cuello uterino y la vagina forman el conducto de salida, para la sangre menstrual cada mes y, tras unas 40 semanas de embarazo, para el bebé.'},
  ]},
  {name:'Tomar el pulso', blurb:'Siete lugares donde sentir tu latido.', stops:[
    {match:'radial artery', title:'En la muñeca', text:'El pulso radial: dos dedos del lado del pulgar en la cara interna de la muñeca. Es el que suelen tomar en consulta. Nunca uses tu pulgar, que tiene pulso propio.'},
    {match:'common carotid', title:'En el cuello', text:'Junto a la tráquea, bajo el ángulo de la mandíbula. Es el pulso más fuerte y el que se comprueba en una emergencia. Presiona solo un lado a la vez.'},
    {match:'brachial artery', title:'En el pliegue del codo', text:'La arteria braquial, donde se escucha la presión arterial con el manguito. Es el pulso que se toma en los bebés.'},
    {match:'^femoral artery$', title:'En la ingle', text:'A mitad del pliegue de la ingle. Se percibe con fuerza incluso cuando el pulso de la muñeca es demasiado débil.'},
    {match:'^popliteal artery$', title:'Detrás de la rodilla', text:'En lo profundo del hueco detrás de la rodilla. Flexiona ligeramente la rodilla para relajar el tejido que la cubre.'},
    {match:'posterior tibial', title:'En el tobillo', text:'Justo detrás del relieve interno del tobillo. Los médicos lo palpan para evaluar el flujo sanguíneo hacia el pie.'},
    {match:'dorsalis pedis', title:'En el empeine', text:'Por fuera del tendón del dedo gordo. Sentir pulso aquí indica que la sangre llega hasta el extremo de la pierna.'},
  ]},
];

// Suggested questions for Claude.
export const QUESTIONS = ['¿Qué hace?', '¿Qué puede fallar aquí?', '¿Cómo puedo encontrarlo en mi cuerpo?'];

// "Encuéntralo en tu cuerpo": only for structures you can genuinely feel or see on your own body.
