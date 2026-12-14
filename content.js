// Teaching content that spans structures: systems, names, search words, groups and tours.
// What each single structure is lives in structures.js.

// Learning systems, in the order a person meets them from the outside in.
export const SYSTEMS = [
  {key:'muscular', name:'Muscles', colour:'#b8473d',
   blurb:'Skeletal muscle is about 40% of body weight. Muscles only pull, never push, so they work in opposing pairs across joints.'},
  {key:'skeletal', name:'Skeleton', colour:'#d9cdb2',
   blurb:'An adult has about 206 bones. They hold you up, protect the organs, store calcium and make blood cells in their marrow.'},
  {key:'cardio', name:'Heart & vessels', colour:'#c22d2d',
   blurb:'The heart pushes about 5 litres of blood a minute through arteries (red here) and collects it back through veins (blue).'},
  {key:'respiratory', name:'Lungs & airway', colour:'#e39a9a',
   blurb:'Air runs down the trachea into branching bronchi and about 480 million alveoli, where oxygen crosses into the blood.'},
  {key:'digestive', name:'Digestion', colour:'#d58a6d',
   blurb:'A tube about 8 metres long from mouth to rectum, with the liver, gallbladder and pancreas adding juices along the way.'},
  {key:'urinary', name:'Kidneys & bladder', colour:'#9a4a3c',
   blurb:'The kidneys filter about 180 litres of blood plasma a day and return all but 1 to 2 litres of it as urine.'},
  {key:'nervous', name:'Brain & nerves', colour:'#e2bd3a',
   blurb:'The brain and spinal cord, and the nerves that carry their messages to every muscle and back from every patch of skin.'},
  {key:'glands', name:'Glands & immunity', colour:'#c9973c',
   blurb:'Hormone glands such as the pituitary and adrenals, with the thymus and spleen, which train and filter immune cells.'},
  {key:'reproductive', name:'Reproductive', colour:'#c98d82',
   blurb:'The organs of reproduction, shown for the figure on screen, male or female.'},
  {key:'skin', name:'Skin', colour:'#c99a7c',
   blurb:'Real skin over the body. Switch it off to peel it away and leave a glass outline.'},
];

const R = (s) => new RegExp(s, 'i');
// Names: "Left rib4" -> "rib 4"; "T5" -> "T5 vertebra". Side is shown separately.
export function plainName(n) {
  if (/^(left|right) (atrium|ventricle) of heart$|^right pulmonary artery$/i.test(n)) return n;  // these sides are names, not a pair
  return n.replace(/^(left|right) /i, '').replace(/ of (left|right) /i, ' of ');
}
export function displayName(n) {
  let s = plainName(n);
  const v = s.match(/^([CTL])(\d{1,2})$/);
  if (v) s = `${{C: 'Cervical', T: 'Thoracic', L: 'Lumbar'}[v[1]]} vertebra ${v[1]}${v[2]}`;
  s = s.replace(/^rib(\d+)$/i, 'Rib $1').replace(/^cartilage(\d+)$/i, 'Costal cartilage $1');
  s = s.replace(/^discs$/i, 'Intervertebral discs').replace(/^adrenal$/i, 'Adrenal gland').replace(/^thyroid$/i, 'Thyroid gland');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Everyday words people search with, mapped to the anatomical name.
export const SYNONYMS = [
  ['kneecap','patella'],['knee','patella'],['elbow','humerus'],['thigh','femur'],['arm','humerus'],['leg','tibia'],['chest','pectoralis major'],['belly','stomach'],['neck','sternocleidomastoid'],['back','erector spinae'],['voice','larynx'],['bum','gluteus maximus'],['butt','gluteus maximus'],['collarbone','clavicle'],['shoulder blade','scapula'],['shin','tibia'],['thigh bone','femur'],
  ['breastbone','sternum'],['sternum','body of sternum'],['jaw','mandible'],['jawbone','mandible'],['cheekbone','zygomatic'],['skull','parietal'],
  ['calf','gastrocnemius'],['achilles','calcaneal tendon'],['heel','calcaneus'],['abs','rectus abdominis'],['six pack','rectus abdominis'],
  ['pecs','pectoralis major'],['lats','latissimus dorsi'],['traps','trapezius'],['glutes','gluteus'],['shin muscle','tibialis anterior'],['thumb','thenar muscles'],['buttock','gluteus maximus'],
  ['quads','quadriceps'],['hamstring','hamstrings'],['biceps','biceps brachii'],['triceps','triceps brachii'],['shoulder','deltoid'],
  ['windpipe','trachea'],['gullet','esophagus'],['food pipe','esophagus'],['voice box','larynx'],['adam','larynx'],['vocal cords','vocal folds'],['tailbone','coccyx'],['saliva','salivary'],['smell','olfactory nerve'],['hearing','vestibulocochlear nerve'],['blood test','median cubital vein'],['heart valve','valve'],['chamber','of heart'],['mumps','parotid gland'],['gallstone','bile duct'],
  ['gut','small intestine'],['bowel','large intestine'],['intestine','small intestine'],['large intestine','colon'],['tummy','stomach'],
  ['backbone','vertebra'],['spine','vertebra'],['ribs','rib'],['tooth','tooth'],['teeth','tooth'],['wisdom','molar'],
  ['memory','hippocampus'],['womb','uterus'],['ovaries','ovary'],['egg','ovary'],['tubes','fallopian tube'],['oviduct','fallopian tube'],['bartholin','greater vestibular gland'],['labia','labium'],['vulva','vulva'],['testicle','testis'],['testes','testis'],['sperm duct','deferent duct'],['vas deferens','deferent duct'],['scrotum','testis'],['parkinson','substantia nigra'],['tailbone','coccyx'],['eye colour','iris'],['eye color','iris'],['funny bone','ulnar nerve'],['sciatica','sciatic nerve'],['pulse','radial artery'],['carpal tunnel','median nerve'],['varicose','great saphenous vein'],['nerve','nerve'],['artery','artery'],['vein','vein'],['balance','cerebellum'],['vision','occipital lobe'],['eye','eyeball'],
  ['main artery','aorta'],['jugular','internal jugular vein'],['carotid','common carotid artery'],['heart','wall of heart'],
  ['lung','lung'],['brain','cerebral'],['hip','hip bone'],['pelvis','hip bone'],['wrist','scaphoid'],['ankle','talus'],
];

// cut: the axis (0 x, 2 z) a group can be cut open along.
// Groups: a whole made of several structures. A part is in a group when its name matches.
export const GROUPS = [
  {name:'Heart', cut:2, re:R('of heart$|wall of heart|valve|papillary|coronary|cardiac vein|coronary sinus|great cardiac|middle cardiac|posterior veins of left ventricle|septal branches|^heart$|aorta root|pulmonary trunk'),
    note: 'A fist-sized muscular pump, about 300 g, that beats some 100,000 times a day. Its right side sends blood to the lungs; its thicker left side sends it to the rest of the body.'},
  {name:'Lungs', re:R('lung'),
    note: 'The right lung has three lobes and the left two, leaving room for the heart. Together they hold about 6 litres of air, though a quiet breath moves only half a litre.'},
  {name:'Airway', re:R('^trachea$|^bronch|^larynx$|^epiglottis$|^vocal folds$|^pharynx$|of larynx$'),
    note: 'The path air takes from the throat to the lungs: larynx, trachea and the two main bronchi, held open by rings of cartilage.'},
  {name:'Heart valves', re:R('valve$'),
    note: 'Four one-way valves: tricuspid and mitral between atria and ventricles, pulmonary and aortic at the exits. Together they open and close about 100,000 times a day.'},
  {name:'Male reproductive', sex:'male', re:R('penis|testis|epididym|deferent|seminal|prostate|^urethra$'),
    note: 'The testes, which make sperm and testosterone; the epididymis and deferent duct, which store and carry sperm; the glands that add fluid; and the penis.'},
  {name:'Female reproductive', sex:'female', re:R('^uterus$|^cervix of uterus$|^uterine cavity$|^cervical canal$|^vagina$|^ovary$|fallopian|fimbriae'),
    note: 'The ovaries, which hold and release eggs and make hormones; the fallopian tubes, where fertilisation happens; the uterus, where a pregnancy grows; and the cervix and vagina.'},
  {name:'Vulva', sex:'female', re:R('mons pubis|labium|clitoris|vestibule of vagina|^hymen$|bulb of vestibule|vestibular gland|paraurethral'),
    note: 'The female external genitals: the mons pubis, labia, clitoris and vestibule around the openings of the urethra and vagina.'},
  {name:'Ligaments of the uterus', sex:'female', re:R('ligament of uterus|ovarian ligament|suspensory ligament of ovary|uterosacral|cardinal ligament'),
    note: 'Bands and folds that hold the uterus, tubes and ovaries in place while letting the uterus grow many times its size in pregnancy.'},
  {name:'Perineum', sex:'female', re:R('perineal|ischiocavernosus|bulbospongiosus'),
    note: 'The diamond-shaped region between the thighs, closed by a layer of small muscles meeting at the perineal body.'},
  {name:'Breast', sex:'female', re:R('^breast gland$|^lactiferous ducts$'),
    note: 'Glandular tissue and ducts in a bed of fat, lying on the chest muscles. It changes through puberty, the menstrual cycle, pregnancy and menopause.'},
  {name:'Uterine and ovarian vessels', sex:'female', re:R('^(uterine|ovarian) (artery|vein)$'),
    note: 'The arteries and veins supplying the uterus and ovaries. The ovarian ones come from high in the abdomen, a reminder that the ovaries start life near the kidneys.'},
  {name:'Voice box', re:R('^larynx$|^epiglottis$|^vocal folds$|of larynx$'),
    note: 'The larynx with its epiglottis and vocal folds: a valve that guards the airway when you swallow and makes sound when you speak.'},
  {name:'Hindbrain', sys:'nervous', re:R('^cerebellum$|vermis|flocculus|dentate|^pons$|^brainstem$|medullary pyramid|inferior olive|middle cerebellar peduncle|^fourth ventricle$'),
    note: 'The cerebellum, pons and medulla, which run balance, coordination, breathing and heart rate, and carry everything passing between brain and body.'},
  {name:'Midbrain', sys:'nervous', re:R('cerebral peduncle|colliculus|red nucleus|substantia nigra|cerebral aqueduct'),
    note: 'The short top of the brainstem, with reflex centres for sight and hearing and the dopamine cells of the substantia nigra.'},
  {name:'Eye', oneSide:true, re:R('^eye$|^cornea$|^iris$|^pupil$|^lens$|^ciliary body$|^retina$'),
    note: 'About 24 mm across. The cornea and lens focus light on the retina, which holds about 120 million rods and 6 million cones.'},
  {name:'Eye muscles', oneSide:true, re:R('^(superior|inferior|lateral|medial) (rectus|oblique)$'),
    note: 'Six small muscles for each eye, aiming it within a fraction of a degree so both eyes see the same point.'},
  {name:'Ear', oneSide:true, re:R('^eardrum$|^malleus$|^incus$|^stapes$|^cochlea$|^semicircular canals$'),
    note: 'The working parts of hearing and balance, hidden in the temporal bone. Three tiny bones carry sound from the eardrum to the cochlea; the semicircular canals sense movement of the head.'},
  {name:'Spinal cord and roots', sys:'nervous', re:R('^spinal cord$|rootlets|filum terminale|cauda equina|spinal nerve roots'),
    note: 'The spinal cord, about 45 cm long, and the roots and rootlets that connect it to 31 pairs of spinal nerves.'},
  {name:'Biliary tree', re:R('^gallbladder$|cystic duct|^bile duct$|pancreatic duct|major papilla'),
    note: 'The ducts carrying bile from the liver and gallbladder, and juice from the pancreas, into the duodenum.'},
  {name:'Colon and caecum', re:R('^large intestine$|^caecum$|taeniae|epiploic|ileocaecal|^appendix$'),
    note: 'The large intestine from the caecum, where the small intestine enters, round the abdomen to the rectum.'},
  {name:'Salivary glands', re:R('^(parotid|submandibular|sublingual) gland$'),
    note: 'Three pairs of major glands, parotid, submandibular and sublingual, making about a litre of saliva a day to wet, taste and start digesting food.'},
  {name:'Cranial nerves', kind:'nerve', re:R('^(olfactory|optic|oculomotor|trochlear|trigeminal|abducens|facial|vestibulocochlear|glossopharyngeal|vagus|accessory|hypoglossal) nerve$'),
    note: 'Twelve pairs of nerves that leave the brain directly rather than the spinal cord. They carry smell, sight, hearing, taste, and the movements of the eyes, face and tongue; the vagus reaches down to the gut.'},
  {name:'Basal ganglia', re:R('^(caudate nucleus|putamen|globus pallidus)$'),
    note: 'Deep nuclei in each hemisphere that select which movement to make and smooth it once it starts. Parkinson\'s and Huntington\'s diseases both begin here.'},
  {name:'Memory circuit', re:R('^(hippocampus|fornix|mammillary bodies|amygdala)$'),
    note: 'The hippocampus, amygdala, fornix and mammillary bodies: a loop that turns experiences into lasting memories and tags them with emotion.'},
  {name:'Ventricles of the brain', sys:'nervous', re:R('ventricle$|cerebral aqueduct'),
    note: 'Part of the fluid-filled chambers inside the brain. Cerebrospinal fluid made here cushions the brain, which floats in it.'},
  {name:'Arteries of the brain', kind:'artery', re:R('cerebral arter|basilar|vertebral artery|internal carotid'),
    note: 'The brain is a fifth of the body\'s oxygen use from 2% of its weight. Two carotid and two vertebral arteries feed it, joined in a ring underneath so one blockage need not starve it.'},
  {name:'Arteries of the face and scalp', kind:'artery', re:R('^(facial|lingual|occipital|maxillary|posterior auricular|superficial temporal|superior thyroid) artery$|external carotid'),
    note: 'Branches of the external carotid. The face and scalp are so well supplied that small cuts there bleed freely and heal fast.'},
  {name:'Brain', cut:0, sys:'nervous', re:R('^cerebrum$|vermis|flocculus|dentate|pyramid|olive|red nucleus|nigra|subthalamic|interthalamic|olfactory bulb|^cerebellum$|^brainstem$|cerebell|brainstem|gyr|lobe|thalam|hippocamp|amygdala|putamen|caudate|pallidus|pons|medulla|midbrain|commissure|fornix|insula|callosum|capsule|colliculus|geniculate|septum|choroid|habenula|mammillary|tuber|lamina|aqueduct|foramen|stria|lobule|white matter|peduncle|fossa|ventricle|hypothal|pineal'),
    note: 'About 1.4 kg, using a fifth of the body\'s energy. The cerebrum thinks and feels, the cerebellum coordinates movement, and the brainstem keeps you breathing.'},
  {name:'Intestines', re:R('intestine|^duodenum$|^jejunum$|ileum$|^colon$|^appendix$|^rectum$|^caecum$|taeniae|epiploic|ileocaecal'),
    note: 'About 7.5 metres of gut in total: the small intestine absorbs nutrients and the large intestine reclaims water.'},
  {name:'Skull', re:R('^skull$|^mandible$|^teeth$|^(frontal|parietal|occipital|temporal|sphenoid|zygomatic) bone|^maxilla$'),
    note: '22 bones locked together at wavy seams called sutures, protecting the brain and holding the eyes, ears and teeth.'},
  {name:'Spine', sys:'skeletal', re:R('^[CTL]\\d{1,2}$|vertebra|^atlas$|^axis$|^sacrum$|^coccyx|^discs$|intervertebral'),
    note: '33 vertebrae: 7 in the neck, 12 in the chest, 5 in the lower back, then the fused sacrum and coccyx. Its S-shaped curves work like a spring.'},
  {name:'Rib cage', re:R('^rib ?\\d+$|\\brib$|cartilage ?\\d+$|costal cartilage|^sternum$|manubrium|xiphoid'),
    note: '12 pairs of ribs, the breastbone and the cartilage between them: a flexible cage that protects the heart and lungs and expands with every breath.'},
  {name:'Pelvis', re:R('hip bone|^sacrum$|pubic symphysis'),
    note: 'A basin of bone that carries the weight of the upper body to the legs and cradles the bladder, bowel and reproductive organs.'},
  {name:'Arm bones', re:R('^humerus$|^radius$|^ulna$|hand bones'),
    note: 'The humerus in the upper arm, radius and ulna in the forearm, and 27 small bones in each hand.'},
  {name:'Leg bones', re:R('^femur$|^patella$|^tibia$|^fibula$|foot bones'),
    note: 'The femur, kneecap, tibia and fibula, and 26 bones in each foot. Built for load: they carry your whole weight with every step.'},
  {name:'Quadriceps', re:R('rectus femoris|vastus|quadriceps tendon'),
    note: 'Four muscles at the front of the thigh that straighten the knee. Together they are the strongest muscle group in the body.'},
  {name:'Calf muscles', re:R('gastrocnemius|soleus|plantaris|calcaneal tendon'),
    note: 'The gastrocnemius and soleus, joining at the Achilles tendon. They lift your heel with every step, and squeeze blood back up the leg.'},
  {name:'Abdominal wall', re:R('rectus abdominis|external oblique|internal oblique|transversus abdominis'),
    note: 'Layers of muscle that hold the organs in, bend and twist the trunk, and brace the body when you lift, cough or push.'},
  {name:'Rotator cuff', re:R('supraspinatus|infraspinatus|teres minor|subscapularis'),
    note: 'Four muscles that hold the ball of the shoulder in its shallow socket, giving the shoulder the widest range of any joint.'},
  {name:'Chewing muscles', re:R('masseter|temporalis|pterygoid'),
    note: 'The masseter and temporalis close the jaw. Together they can bite with a force of around 70 kg at the molars.'},
  {name:'Kidneys', re:R('kidney'),
    note: 'Two bean-shaped filters, each about 11 cm long, tucked against the back muscles under the lower ribs. Together they clean all your blood plasma about 60 times a day.'},
  {name:'Great vessels', sys:'cardio', re:R('aorta|vena cava|pulmonary (trunk|arter|vein)|brachiocephalic trunk'),
    note: 'The large arteries and veins attached to the heart, carrying blood out to the lungs and body and back again.'},
  {name:'Aorta', re:R('aorta'),
    note: 'The body\'s main artery, about 2.5 cm across where it leaves the heart. It arches over the heart, runs down beside the spine and splits in two at the level of the navel.'},
  {name:'Carotid arteries', re:R('carotid'),
    note: 'The main arteries of the neck. Each common carotid splits at the level of the voice box into an internal branch for the brain and an external branch for the face.'},
  {name:'Arteries of the arm', kind:'artery', re:R('^(axillary|brachial|radial|ulnar) artery$|palmar arches'),
    note: 'One artery runs the whole arm, renamed as it goes: subclavian, axillary, brachial, then radial and ulnar in the forearm, joined again in the palm.'},
  {name:'Arteries of the leg', kind:'artery', re:R('^(femoral|popliteal|anterior tibial|posterior tibial|fibular) artery$|dorsalis pedis'),
    note: 'The femoral artery runs down the thigh, becomes the popliteal behind the knee, then splits into three arteries for the leg and foot.'},
  {name:'Veins of the arm', kind:'vein', re:R('^(axillary|cephalic|basilic|median cubital|median antebrachial) vein$|^(brachial|radial|ulnar) veins$'),
    note: 'Surface veins you can see (cephalic, basilic, median cubital) and deep veins running in pairs beside the arteries.'},
  {name:'Veins of the leg', kind:'vein', re:R('^(femoral|popliteal) vein$|saphenous|deep leg veins|dorsal venous arch'),
    note: 'Deep veins carry most of the blood back up, squeezed by the calf muscles; surface veins like the great saphenous drain the skin. One-way valves keep it all moving uphill.'},
  {name:'Nerves of the arm', kind:'nerve', re:R('brachial plexus|^(axillary|musculocutaneous|radial|median|ulnar) nerve$'),
    note: 'Five main nerves from the brachial plexus: axillary, musculocutaneous, radial, median and ulnar, each owning its own muscles and patch of skin.'},
  {name:'Nerves of the leg', kind:'nerve', re:R('^(femoral|obturator|sciatic|tibial|common fibular|deep fibular|superficial fibular|lateral femoral cutaneous|posterior femoral cutaneous|superior gluteal|inferior gluteal) nerve$'),
    note: 'From the lower spine through the lumbar and sacral plexuses: the femoral nerve to the front of the thigh, the sciatic down the back, and their branches to the leg and foot.'},
  {name:'Hamstrings', re:R('biceps femoris|semitendinosus'),
    note: 'Three muscles at the back of the thigh that bend the knee and pull the thigh back. They are often strained in sprinting.'},
  {name:'Inner thigh muscles', re:R('^adductor (longus|brevis|magnus)$|^gracilis$|^pectineus$'),
    note: 'The adductors, gracilis and pectineus, pulling the legs together and steadying the pelvis as you walk.'},
  {name:'Muscles of the face', re:R('^(frontalis|occipitalis|procerus|nasalis|risorius|mentalis|buccinator|platysma)$|orbicularis|levator labii|zygomaticus|depressor|epicranial'),
    note: 'More than 20 small muscles set into the skin rather than moving joints. They make every expression and close the eyes and mouth; all are run by the facial nerve.'},
  {name:'Muscles of the hand', oneSide:true, re:R('thenar|lumbricals|adductor pollicis|dorsal interossei'),
    note: 'The small muscles inside the hand: the thumb and little-finger pads, lumbricals and interossei, which make fine, precise movements possible.'},
];

// Descriptions, tried in order against the structure's name without "left"/"right".
// Written for a curious adult: what it is, what it does, one thing worth remembering.
// Guided tours. Each stop names structures by pattern (tested against names without left/right);
// stops whose structures are missing are skipped, and a tour needs three stops to be offered.
export const TOURS = [
  {name:'Follow a meal', blurb:'From the lips to the large intestine.', stops:[
    {match:'^teeth$|^tongue$|mouth|labial|gingiva|salivary|parotid|submandibular|sublingual', title:'Mouth', text:'Teeth cut and grind, the tongue shapes a ball of food, and saliva starts digesting starch before you swallow.'},
    {match:'^epiglottis$|^pharynx$', title:'The swallow', text:'The tongue pushes food into the throat, and the epiglottis folds down over the windpipe so it goes the right way.'},
    {match:'^esophagus$|^oesophagus$', title:'Oesophagus', text:'A wave of muscle carries each swallow down behind the heart to the stomach in about eight seconds.'},
    {match:'^stomach$', title:'Stomach', text:'Acid and churning reduce food to a thick liquid over two to four hours, released a little at a time.'},
    {match:'^liver$|gallbladder|pancrea', title:'Liver, gallbladder and pancreas', text:'Bile from the liver and gallbladder breaks up fat; the pancreas adds the enzymes that do most of the digesting.'},
    {match:'^duodenum$|^jejunum$|^ileum$|^small intestine$', title:'Small intestine', text:'About 6 metres long. Its folded lining absorbs almost all the nutrients, starting in the duodenum where the juices arrive.'},
    {match:'^colon$|^caecum$|appendix|^large intestine$', title:'Large intestine', text:'Water is pulled back into the body here while gut bacteria ferment what is left. This stage takes a day or more.'},
    {match:'^rectum$', title:'Rectum', text:'Stretch receptors signal when it fills. Total time from meal to exit: typically one to three days.'},
  ]},
  {name:'The circuit of blood', blurb:'One trip round the double loop.', stops:[
    {match:'wall of heart|^heart$|of heart$', title:'The heart', text:'Two pumps side by side, each with an atrium above and a ventricle below. Blood from the body enters the right side; blood from the lungs enters the left.'},
    {match:'valve$', title:'Four valves', text:'One-way valves at the exit of every chamber keep blood moving forwards. Their closing makes the "lub-dub" you hear through a stethoscope.'},
    {match:'pulmonary artery|pulmonary trunk', title:'To the lungs', text:'The right ventricle pushes oxygen-poor blood into the pulmonary trunk, at low pressure, towards the lungs.'},
    {match:'lung', title:'Through the lungs', text:'Blood passes through capillaries so narrow that red cells go single file, swapping carbon dioxide for oxygen in under a second.'},
    {match:'pulmonary vein', title:'Back to the heart', text:'Oxygen-rich blood returns through the pulmonary veins into the left atrium.'},
    {match:'ascending aorta|arch of aorta|aorta root|common carotid', title:'Out to the body', text:'The left ventricle squeezes hard enough to lift blood up to the brain. The aorta carries it out to every organ.'},
    {match:'coronary', title:'Feeding the heart itself', text:'The first branches of all go straight back into the heart muscle: the coronary arteries.'},
    {match:'descending aorta|thoracic aorta|abdominal aorta|renal artery|celiac|mesenteric artery', title:'Down the aorta', text:'Branches peel off to the gut and the kidneys. The kidneys alone take a fifth of the flow.'},
    {match:'vena cava', title:'Home again', text:'Used blood returns through the venae cavae into the right atrium. A full circuit takes about a minute at rest.'},
  ]},
  {name:'Take a breath', blurb:'What moves, and where the air goes.', stops:[
    {match:'^diaphragm$', title:'The diaphragm drops', text:'Breathing in starts here: the dome contracts and flattens, lowering the pressure in the chest.'},
    {match:'external intercostal|^rib ?\\d+$|\\brib$', title:'The ribs lift', text:'Muscles between the ribs swing them up and out like bucket handles, widening the chest still further.'},
    {match:'^vocal folds$|^larynx$', title:'Past the voice box', text:'Air passes between the vocal folds in the larynx. Close them and you can hold your breath; let them vibrate and you speak.'},
    {match:'^trachea$', title:'Down the windpipe', text:'Air flows down the trachea, warmed and moistened on the way, its cartilage rings keeping it open.'},
    {match:'bronch', title:'Into the bronchi', text:'The airway branches about 23 times, from the two main bronchi down to tubes thinner than a hair.'},
    {match:'lung', title:'The lungs fill', text:'A quiet breath moves about half a litre. Breathing out is mostly passive: the lungs simply spring back.'},
    {match:'scalenus|sternocleidomastoid', title:'When you need more', text:'In hard exercise the neck muscles join in, lifting the top of the rib cage for a bigger breath.'},
  ]},
  {name:'Standing up from a chair', blurb:'The muscles that lift your weight.', view:'side', stops:[
    {match:'gluteus maximus', title:'Hips first', text:'The gluteus maximus, the largest muscle in the body, pulls the hip straight and raises the trunk over the feet.'},
    {match:'rectus femoris|vastus', title:'Knees next', text:'The quadriceps straighten the knee. The kneecap acts as a pulley, increasing their leverage by about a third.'},
    {match:'biceps femoris|semitendinosus|semimembranosus|^hamstrings$', title:'Hamstrings steady', text:'Although they bend the knee, here the hamstrings help pull the hip back, working with the glutes.'},
    {match:'gastrocnemius|soleus|calcaneal tendon', title:'Ankles hold', text:'The calf muscles stop you tipping forward once you are up.'},
    {match:'^femur$|^tibia$|^patella$', title:'The levers', text:'Femur and tibia carry the load. Standing, each knee carries about half your weight; climbing stairs, about three times that.'},
  ]},
  {name:'Brain to body', blurb:'How a decision becomes a movement.', stops:[
    {match:'^cerebrum$|precentral gyrus', title:'The decision', text:'A strip of cortex at the top of the cerebrum, the motor cortex, sends the command. The left hemisphere moves the right side of the body.'},
    {match:'^cerebellum$', title:'The fine-tuning', text:'The cerebellum compares what you meant to do with what you are doing, and corrects it many times a second.'},
    {match:'medullary pyramid|medulla oblongata', title:'The crossing', text:'The motor fibres run down the pyramids of the medulla, and at their lower end most cross to the other side. That is why each hemisphere moves the opposite half of the body.'},
    {match:'^spinal cord$', title:'The cable', text:'The signal runs down the spinal cord at up to 100 metres a second, leaving it in the lower neck.'},
    {match:'brachial plexus|spinal nerve roots', title:'The junction box', text:'Nerve roots from the neck braid together in the brachial plexus and re-sort into the nerves of the arm.'},
    {match:'musculocutaneous nerve', title:'The nerve', text:'The musculocutaneous nerve carries the command into the front of the upper arm.'},
    {match:'biceps brachii|brachialis', title:'The muscle', text:'At the muscle the nerve releases a chemical messenger and thousands of fibres contract together. Brain to biceps takes about a fiftieth of a second.'},
  ]},
  {name:'The path of an egg', sex:'female', blurb:'From the ovary to the womb, and out.', stops:[
    {match:'^ovary$', title:'Released', text:'About once a month a follicle in one ovary bursts and releases a single egg, around the middle of the cycle.'},
    {match:'fimbriae', title:'Caught', text:'The fringed end of the fallopian tube sweeps over the ovary and draws the egg in.'},
    {match:'^fallopian tube$', title:'Met', text:'If sperm are present, fertilisation usually happens here, in the outer part of the tube. The egg can be fertilised for only about a day.'},
    {match:'^uterus$|^uterine cavity$', title:'Implanted', text:'About a week later the embryo burrows into the thickened lining of the uterus. If no embryo arrives, the lining is shed as a period.'},
    {match:'^cervix of uterus$|^cervical canal$|^vagina$', title:'Out', text:'The cervix and vagina form the way out, for menstrual blood each month and, after about 40 weeks of pregnancy, for a baby.'},
  ]},
  {name:'Taking a pulse', blurb:'Seven places to feel your heartbeat.', stops:[
    {match:'radial artery', title:'At the wrist', text:'The radial pulse: two fingers on the thumb side of the inner wrist. This is the one nurses take. Never use your thumb, which has a pulse of its own.'},
    {match:'common carotid', title:'In the neck', text:'Beside the windpipe, under the angle of the jaw. The strongest pulse, and the one checked in an emergency. Press one side at a time.'},
    {match:'brachial artery', title:'Inside the elbow', text:'The brachial artery, where a blood-pressure cuff listens. It is the pulse used for babies.'},
    {match:'^femoral artery$', title:'In the groin', text:'Midway along the crease of the groin. Strong even when the wrist pulse is too weak to feel.'},
    {match:'^popliteal artery$', title:'Behind the knee', text:'Deep in the hollow behind the knee. Bend the knee a little to relax the tissue over it.'},
    {match:'posterior tibial', title:'At the ankle', text:'Just behind the bump of the inner ankle. Doctors check it to judge blood flow to the foot.'},
    {match:'dorsalis pedis', title:'On top of the foot', text:'Outside the tendon of the big toe. A pulse here means blood is reaching the very end of the leg.'},
  ]},
];

// Suggested questions for Claude.
export const QUESTIONS = ['What does it do?', 'What can go wrong with it?', 'How can I find it on my own body?'];

// "Find it on yourself": only for structures you can genuinely feel or see on your own body.
