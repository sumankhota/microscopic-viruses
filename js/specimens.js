/* The ten specimens: names, words and sources. Geometry lives in models.js.
   Plain language, written for a curious reader. Facts follow WHO and CDC pages linked per entry.
   Colours: muted field-guide inks. Nothing darker than #8f98a7 so parts never read as holes. */
import * as M from './models.js';

const C = {
  spike: '#dcb88c', spike2: '#c9a2a0', envelope: '#ccd4c6', matrix: '#b9c4cf', capsid: '#e9e0cc',
  nucleo: '#e6cf9f', genome: '#a9a0c4', core: '#d9c3ae', dark: '#a8b2a6', fiber: '#c7b59a',
};

export const SPECIMENS = [
  {
    id: 'sars-cov-2', name: 'SARS-CoV-2', family: 'Coronaviridae', disease: 'COVID-19', build: M.sarsCov2,
    size: 'about 60 to 140 nm across', genome: 'Single-stranded RNA, about 30,000 bases', shape: 'Round particle with a crown of spikes', envelope: 'Yes',
    intro: 'A round, fatty envelope bristling with club-shaped spikes. The spikes give coronaviruses their crown-like look. Inside, one long RNA strand is packed into bead-like bundles.',
    parts: [
      { name: 'Spike (S) protein', color: C.spike, fn: 'The spike grabs the ACE2 receptor on human cells and then fuses the virus with the cell so the RNA can get in. It is the main target of COVID-19 vaccines and of the antibodies your body makes.' },
      { name: 'Lipid envelope', color: C.envelope, fn: 'A thin fatty membrane taken from the last cell the virus left, studded with small membrane (M) and envelope (E) proteins. Soap and alcohol break it apart, which is why hand washing works.' },
      { name: 'Nucleocapsid (N) protein', color: C.nucleo, fn: 'N proteins bind along the RNA like beads on a string. They protect the genome and help pack it neatly into a new particle.' },
      { name: 'RNA genome', color: C.genome, fn: 'About 30,000 letters of RNA, one of the largest genomes of any RNA virus. Once inside a cell it is read directly to make viral proteins and copies of itself.' },
    ],
    illness: {
      disease: 'COVID-19', alt: 'coronavirus disease 2019',
      spread: 'Spreads mainly through the air in small respiratory particles from an infected person, most easily at close range or in crowded, poorly ventilated rooms.',
      symptoms: ['Fever or chills', 'Cough and sore throat', 'Tiredness and muscle aches', 'Headache', 'Runny or blocked nose', 'New loss of taste or smell'],
      complications: ['Pneumonia and trouble breathing', 'Acute respiratory distress', 'Blood clots, heart and other organ problems', 'Long COVID: symptoms lasting months', 'Severe illness is more likely in older people and those with other conditions'],
      sources: [
        { org: 'WHO', title: 'Coronavirus disease (COVID-19) fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/coronavirus-disease-(covid-19)' },
        { org: 'CDC', title: 'Symptoms of COVID-19', url: 'https://www.cdc.gov/covid/signs-symptoms/index.html' },
      ],
    },
  },
  {
    id: 'ebola', name: 'Ebola virus', family: 'Filoviridae', disease: 'Ebola disease', build: M.ebola,
    size: 'about 80 nm wide, often 1,000 nm or more long', genome: 'Single-stranded RNA, about 19,000 bases', shape: 'Long thread, often curled into a hook or loop', envelope: 'Yes',
    intro: 'A long thread of a virus, often bent into a shepherd\u2019s crook, a "6" or a loop. A coiled nucleocapsid runs down the middle of the tube like a spring inside a hose.',
    parts: [
      { name: 'Glycoprotein (GP) spikes', color: C.spike, fn: 'Short spikes that latch onto a host cell and pull the virus inside, then help it fuse and release its contents. Antibody treatments and the Ebola vaccine are aimed at GP.' },
      { name: 'Lipid envelope', color: C.envelope, fn: 'The outer membrane, borrowed from the infected cell as the new thread buds out. It holds the GP spikes in place.' },
      { name: 'VP40 matrix', color: C.matrix, fn: 'A protein lining just under the envelope. VP40 gives the virus its thread shape and pushes new particles out of the cell.' },
      { name: 'Helical nucleocapsid', color: C.nucleo, fn: 'The RNA genome wrapped in NP protein and coiled into a long helix, with the enzymes the virus needs to copy its RNA riding along.' },
    ],
    illness: {
      disease: 'Ebola disease', alt: 'also called Ebola virus disease, EVD',
      spread: 'Spreads through direct contact with the blood or body fluids of a sick person or someone who died of it, or with infected animals or contaminated items. It is not spread through the air like flu. Symptoms start 2 to 21 days after infection.',
      symptoms: ['Sudden fever', 'Severe tiredness and weakness', 'Muscle pain and headache', 'Sore throat', 'Later, vomiting, diarrhoea and rash', 'Sometimes unexplained bleeding or bruising'],
      complications: ['Severe dehydration', 'Kidney and liver failure', 'Internal and external bleeding', 'Shock and death; on average about half of people with the disease have died, with rates varying by outbreak and care'],
      sources: [
        { org: 'WHO', title: 'Ebola disease fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/ebola-disease' },
        { org: 'CDC', title: 'Signs and symptoms of Ebola disease', url: 'https://www.cdc.gov/ebola/signs-symptoms/index.html' },
      ],
    },
  },
  {
    id: 'influenza-a', name: 'Influenza A virus', family: 'Orthomyxoviridae', disease: 'Influenza (flu)', build: M.influenza,
    size: 'about 80 to 120 nm across', genome: 'Single-stranded RNA in 8 separate segments', shape: 'Round particle covered in two kinds of spike', envelope: 'Yes',
    intro: 'A round envelope covered in two kinds of spike: many rod-shaped hemagglutinins and fewer mushroom-shaped neuraminidases. Inside, the genome is split into eight separate RNA pieces.',
    parts: [
      { name: 'Hemagglutinin (HA)', color: C.spike, fn: 'The most common spike. HA sticks to sugars on cells lining the nose, throat and lungs, then helps the virus fuse its way in. It is the "H" in names like H1N1, and the main target of flu vaccines, which are updated as it changes.' },
      { name: 'Neuraminidase (NA)', color: C.spike2, fn: 'A mushroom-shaped enzyme with a square head that snips those same sugars so newly made viruses can leave the cell instead of sticking to it. It is the "N" in H1N1, and drugs such as oseltamivir block it.' },
      { name: 'Envelope and M1 matrix', color: C.envelope, fn: 'A fatty outer membrane with a layer of M1 protein just underneath. Together they give the particle its shape and hold the genome pieces in place as the virus buds out.' },
      { name: 'Eight RNA segments', color: C.genome, fn: 'Each of the eight genome pieces is coated in NP protein and carries its own polymerase, the enzyme that copies it. When two flu A strains infect the same cell they can swap pieces (reassortment), which is how past pandemic strains arose.' },
    ],
    illness: {
      disease: 'Influenza', alt: 'seasonal flu',
      spread: 'Spreads easily through droplets and small particles when people cough or sneeze, and through hands that touch contaminated surfaces and then the face.',
      symptoms: ['Sudden fever', 'Cough, usually dry', 'Headache', 'Muscle and joint pain', 'Feeling very unwell and tired', 'Sore throat and runny nose'],
      complications: ['Pneumonia, from the virus itself or a bacterial infection on top', 'Worsening of asthma, heart disease or other long-term conditions', 'Sepsis', 'Inflammation of the heart, brain or muscles (rare)'],
      sources: [
        { org: 'WHO', title: 'Influenza (seasonal) fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/influenza-(seasonal)' },
        { org: 'CDC', title: 'Signs and symptoms of flu', url: 'https://www.cdc.gov/flu/signs-symptoms/index.html' },
      ],
    },
  },
  {
    id: 'rabies', name: 'Rabies virus', family: 'Rhabdoviridae', disease: 'Rabies', build: M.rabies, rot: [0, 0, -1.12],
    size: 'about 75 nm wide and 180 nm long', genome: 'Single-stranded RNA, about 12,000 bases', shape: 'Bullet: one rounded end, one flat end', envelope: 'Yes',
    intro: 'Shaped like a bullet, rounded at one end and flat at the other. Inside, the genome is wound into a tight coil that fills the bullet like a spring.',
    parts: [
      { name: 'G glycoprotein', color: C.spike, fn: 'Knob-like spikes that grip receptors on nerve cells and fuse the virus with them. Rabies vaccines teach the body to make antibodies against G.' },
      { name: 'Lipid envelope', color: C.envelope, fn: 'The outer fatty membrane, taken from the infected cell as the virus buds. It anchors the G spikes.' },
      { name: 'Matrix (M) protein', color: C.matrix, fn: 'A protein layer between the envelope and the coil. M squeezes the coil into its bullet shape and helps new viruses bud out.' },
      { name: 'Ribonucleoprotein coil', color: C.nucleo, fn: 'The RNA genome wrapped in N protein and coiled into a tight helix, carrying the enzyme that copies it once inside a nerve cell.' },
    ],
    illness: {
      disease: 'Rabies', alt: 'a brain infection',
      spread: 'Spreads through the saliva of infected animals, usually by a bite or scratch. Dogs cause up to 99% of human cases worldwide. The virus travels along nerves to the brain.',
      symptoms: ['Fever', 'Pain, tingling or burning at the bite wound', 'Agitation, confusion and hyperactivity', 'Fear of water (hydrophobia) and sometimes of drafts of air', 'In paralytic rabies, muscles slowly become paralysed starting from the wound'],
      complications: ['Once symptoms start, rabies is almost always fatal', 'Coma, then death from heart and breathing failure', 'Washing the wound at once and getting post-exposure vaccination quickly can prevent the disease'],
      sources: [
        { org: 'WHO', title: 'Rabies fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/rabies' },
        { org: 'CDC', title: 'About rabies', url: 'https://www.cdc.gov/rabies/about/index.html' },
      ],
    },
  },
  {
    id: 'dengue', name: 'Dengue virus', family: 'Flaviviridae', disease: 'Dengue', build: M.dengue,
    size: 'about 50 nm across', genome: 'Single-stranded RNA, about 11,000 bases', shape: 'Smooth sphere tiled with flat protein rafts', envelope: 'Yes',
    intro: 'A small, smooth sphere. Its surface is tiled with flat envelope proteins lying in rafts of three, like a herringbone floor. Under them sit a membrane, a protein core and the RNA.',
    parts: [
      { name: 'Envelope (E) protein rafts', color: C.spike, fn: 'On a mature particle, 180 E proteins lie flat in 90 pairs, grouped three pairs to a raft, making a smooth outer shell. E binds to cells, then changes shape to fuse the virus with the cell. Many protective antibodies target E.' },
      { name: 'Lipid membrane with M protein', color: C.envelope, fn: 'A fatty membrane under the protein shell, taken from the infected cell. The small M protein sits in it: it is what remains of a larger guard protein (prM) that covers E while the virus matures, and trimming prM to M makes the particle infectious.' },
      { name: 'Capsid (C) protein core', color: C.capsid, fn: 'A shell of C protein that packs and protects the RNA genome at the centre of the particle.' },
      { name: 'RNA genome', color: C.genome, fn: 'About 11,000 letters of RNA, read as one long instruction that the cell turns into all of the viral proteins.' },
    ],
    illness: {
      disease: 'Dengue', alt: 'severe form: severe dengue',
      spread: 'Spread by the bite of infected Aedes mosquitoes, mainly Aedes aegypti, in tropical and subtropical areas. It does not pass directly from person to person through everyday contact.',
      symptoms: ['Many infections cause no symptoms or only mild ones', 'High fever', 'Severe headache and pain behind the eyes', 'Muscle and joint pain', 'Nausea and vomiting', 'Swollen glands and rash'],
      complications: ['Severe dengue, often just as the fever goes down', 'Severe stomach pain and constant vomiting', 'Bleeding gums or nose, blood in vomit or stool', 'Leaking blood vessels, shock and organ damage', 'A second infection with a different dengue type raises the risk'],
      sources: [
        { org: 'WHO', title: 'Dengue and severe dengue fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue' },
        { org: 'CDC', title: 'Symptoms of dengue', url: 'https://www.cdc.gov/dengue/signs-symptoms/index.html' },
      ],
    },
  },
  {
    id: 'measles', name: 'Measles virus', family: 'Paramyxoviridae', disease: 'Measles', build: M.measles,
    size: 'about 100 to 300 nm across', genome: 'Single-stranded RNA, about 16,000 bases', shape: 'Large, lumpy, irregular sphere', envelope: 'Yes',
    intro: 'A large, irregular particle, a little lumpy rather than perfectly round. Two kinds of spike stud the envelope, and a long herringbone nucleocapsid is tangled inside.',
    parts: [
      { name: 'H attachment protein', color: C.spike, fn: 'The hemagglutinin (H) spike is the virus\u2019s hook. It locks onto receptors on immune cells and on cells lining the airway.' },
      { name: 'F fusion protein', color: C.spike2, fn: 'Once H has a grip, the fusion (F) protein merges the viral envelope with the cell membrane. It can also fuse neighbouring cells together into giant cells.' },
      { name: 'Envelope and matrix (M)', color: C.envelope, fn: 'The fatty outer membrane and the M protein layer lining it. M links the envelope to the nucleocapsid and organises the budding of new viruses.' },
      { name: 'Helical nucleocapsid', color: C.nucleo, fn: 'The RNA genome coated with N protein in a long helix, which looks like a herringbone under the microscope. Its copying enzymes ride along.' },
    ],
    illness: {
      disease: 'Measles', alt: 'one of the most contagious diseases known',
      spread: 'Spreads through the air when an infected person breathes, coughs or sneezes. The virus can stay in the air of a room for a while after the person has left.',
      symptoms: ['High fever', 'Cough and runny nose', 'Red, watery eyes', 'Small white spots inside the cheeks', 'A rash that starts on the face and spreads down the body'],
      complications: ['Pneumonia, the most common cause of measles deaths', 'Ear infections, severe diarrhoea and dehydration', 'Brain swelling (encephalitis)', 'Blindness', 'Weakened immune memory for months to years; very rarely a fatal brain disease years later'],
      sources: [
        { org: 'WHO', title: 'Measles fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/measles' },
        { org: 'CDC', title: 'Measles symptoms and complications', url: 'https://www.cdc.gov/measles/signs-symptoms/index.html' },
      ],
    },
  },
  {
    id: 'adenovirus', name: 'Human adenovirus', family: 'Adenoviridae', disease: 'Adenovirus infections', build: M.adenovirus,
    size: 'about 90 nm across, not counting fibres', genome: 'Double-stranded DNA, about 36,000 base pairs', shape: 'Twenty-sided faceted shell with antenna-like fibres', envelope: 'No',
    intro: 'A geometric shell with twenty flat triangular faces and no envelope. At each of its twelve corners a long fibre sticks out like an antenna with a knob on the end.',
    parts: [
      { name: 'Hexon facets', color: C.capsid, fn: 'Hexon proteins tile the twenty triangular faces and make up most of the shell. Small differences in hexons are part of how the many adenovirus types are told apart.' },
      { name: 'Penton base', color: C.matrix, fn: 'A five-sided protein at each of the twelve corners. After the fibre attaches, the penton base grips a second receptor and helps pull the virus into the cell.' },
      { name: 'Fibre with knob', color: C.fiber, fn: 'A long, thin fibre ending in a knob. The knob is the first part to touch a cell and grabs a receptor on its surface.' },
      { name: 'DNA core', color: C.genome, fn: 'A double-stranded DNA genome packed with small core proteins. Once delivered to the nucleus, it takes over the cell to make new viruses.' },
    ],
    illness: {
      disease: 'Adenovirus infections', alt: 'colds, pink eye, stomach bugs and more',
      spread: 'Spreads through close personal contact, coughs and sneezes, and touching contaminated surfaces. Some types spread through water, such as poorly treated swimming pools.',
      symptoms: ['Common-cold or flu-like illness', 'Fever and sore throat', 'Acute bronchitis', 'Pink eye (conjunctivitis)', 'Diarrhoea and vomiting (stomach flu)'],
      complications: ['Pneumonia', 'Bladder infection', 'Rarely, brain or spinal cord problems', 'Severe illness is more likely in people with weakened immune systems or existing lung or heart disease'],
      sources: [
        { org: 'CDC', title: 'About adenovirus', url: 'https://www.cdc.gov/adenovirus/about/index.html' },
      ],
    },
  },
  {
    id: 'norovirus', name: 'Norovirus', family: 'Caliciviridae', disease: 'Norovirus gastroenteritis', build: M.norovirus,
    size: 'about 30 to 40 nm across', genome: 'Single-stranded RNA, about 7,500 bases', shape: 'Small round shell covered in arches and cup-like dimples', envelope: 'No',
    intro: 'A tiny protein shell with no envelope. Arch-shaped protrusions cover it and leave cup-like dimples between them, which is where the family name, from the Latin for cup, comes from.',
    parts: [
      { name: 'P domain arches', color: C.spike, fn: 'Arch-shaped bumps made of paired proteins. They latch onto sugar molecules on cells lining the gut, and they change quickly, which helps new strains dodge immunity.' },
      { name: 'S domain shell', color: C.capsid, fn: 'The inner shell, formed by the shell (S) part of 180 copies of the capsid protein VP1. With no fatty envelope, norovirus is hard to kill: hand sanitisers work poorly against it, so CDC advises washing hands with soap and water and cleaning with bleach-based products.' },
      { name: 'RNA genome', color: C.genome, fn: 'About 7,500 letters of RNA, with a small protein (VPg) attached to one end that helps the cell start reading it.' },
    ],
    illness: {
      disease: 'Norovirus gastroenteritis', alt: 'often called stomach flu, though it is not flu',
      spread: 'Very contagious. Spreads through tiny amounts of vomit or stool, by close contact, contaminated food or water, and touching contaminated surfaces.',
      symptoms: ['Diarrhoea', 'Vomiting', 'Nausea', 'Stomach pain', 'Sometimes fever, headache and body aches', 'Usually starts 12 to 48 hours after exposure and lasts 1 to 3 days'],
      complications: ['Dehydration, especially in young children, older adults and people with other illnesses', 'Signs of dehydration: less urine, dry mouth and throat, dizziness', 'Rarely, hospital care is needed'],
      sources: [
        { org: 'CDC', title: 'About norovirus', url: 'https://www.cdc.gov/norovirus/about/index.html' },
      ],
    },
  },
  {
    id: 'rotavirus-a', name: 'Rotavirus A', family: 'Sedoreoviridae (formerly Reoviridae)', disease: 'Rotavirus gastroenteritis', build: M.rotavirus,
    size: 'about 75 nm across, about 100 nm with spikes', genome: 'Double-stranded RNA in 11 segments', shape: 'Wheel-like sphere of three nested protein layers', envelope: 'No',
    intro: 'Three protein shells nested inside one another, like a wheel within a wheel. The cutaway is stepped so you can see each layer, with short spikes on the outside and eleven RNA pieces at the centre.',
    parts: [
      { name: 'VP4 spike', color: C.spike2, fn: 'Sixty short spikes. Enzymes in the gut trim each spike, which makes the virus able to attach to and enter the cells lining the small intestine.' },
      { name: 'VP7 outer layer', color: C.capsid, fn: 'The outermost shell, pierced by small channels. VP7 and VP4 are the main targets of the immune response and are used to classify strains.' },
      { name: 'VP6 middle layer', color: C.matrix, fn: 'The thick middle shell and the most plentiful protein. Inside a cell the outer layer is shed, and this double-layered particle starts making viral messages.' },
      { name: 'VP2 inner core and 11 RNA segments', color: C.core, fn: 'The thin innermost shell holds eleven pieces of double-stranded RNA and the enzymes that copy them. The genome stays sealed inside; copies are pushed out through channels.' },
    ],
    illness: {
      disease: 'Rotavirus gastroenteritis', alt: 'a leading cause of severe diarrhoea in babies and young children',
      spread: 'Spreads easily from the stool of infected people to hands, objects, food and water, and then to the mouth. Vaccines protect most children from severe illness.',
      symptoms: ['Severe watery diarrhoea', 'Vomiting', 'Fever', 'Stomach pain'],
      complications: ['Dehydration, which can be dangerous for infants and young children', 'Signs include less urine, dry mouth and throat, dizziness', 'In children, crying with few or no tears and unusual sleepiness or fussiness'],
      sources: [
        { org: 'CDC', title: 'About rotavirus', url: 'https://www.cdc.gov/rotavirus/about/index.html' },
      ],
    },
  },
  {
    id: 'hepatitis-b', name: 'Hepatitis B virus', family: 'Hepadnaviridae', disease: 'Hepatitis B', build: M.hepatitisB,
    size: 'about 42 nm across', genome: 'Partly double-stranded circular DNA, about 3,200 bases', shape: 'Round envelope around a spiky round core', envelope: 'Yes',
    intro: 'A small round particle with a core inside a core: a fatty envelope full of surface proteins, around a spiky protein shell that holds a small loop of DNA and its copying enzyme.',
    parts: [
      { name: 'Surface antigen (HBsAg) envelope', color: C.envelope, fn: 'A fatty envelope packed with hepatitis B surface antigen (HBsAg), made of small, middle and large surface proteins. The large one lets the virus attach to liver cells. Hepatitis B vaccines are made from HBsAg, and blood tests look for it.' },
      { name: 'Core capsid (HBcAg)', color: C.capsid, fn: 'A twenty-sided shell built from about 240 copies of the core protein, whose paired tips stick out as spikes. It protects the DNA and delivers it to the nucleus of a liver cell.' },
      { name: 'Circular DNA genome', color: C.genome, fn: 'A tiny loop of DNA in which one strand is complete and the other is only partly made. In the nucleus it is repaired into a stable loop that lets the infection persist for years.' },
      { name: 'Polymerase', color: C.spike, fn: 'The copying enzyme attached to the DNA. It makes new DNA from an RNA copy, a reverse step that many hepatitis B medicines block.' },
    ],
    illness: {
      disease: 'Hepatitis B', alt: 'a liver infection that can be short-term or lifelong',
      spread: 'Spreads through blood and other body fluids: from mother to baby at birth, through sex, and by sharing needles or unsafe injections. A safe and effective vaccine prevents it.',
      symptoms: ['Many people have no symptoms', 'Yellow skin and eyes (jaundice)', 'Dark urine', 'Extreme tiredness', 'Nausea and vomiting', 'Pain in the abdomen'],
      complications: ['Chronic infection, especially when infected as a baby', 'Liver scarring (cirrhosis)', 'Liver cancer', 'Liver failure'],
      sources: [
        { org: 'WHO', title: 'Hepatitis B fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/hepatitis-b' },
        { org: 'CDC', title: 'Hepatitis B basics', url: 'https://www.cdc.gov/hepatitis-b/about/index.html' },
      ],
    },
  },
];
