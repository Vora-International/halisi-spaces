// Questions people really ask before they rent a business space, with plain answers.
// npm run pages writes them into /guide and under /offices, /godowns and /shops as ordinary text, so anybody,
// Google and the AI assistants included, can read them. Only say here what is true today.
const CHECKS = [
    'How do I know the owner is real?',
    'Ask for three things and compare the names: the owner’s ID, the title deed and the KRA PIN. If a company owns the building, ask for its CR12 too. It is the official record of who the directors and shareholders are. Halisi compares these before a space goes up.',
  ],
  SEARCH = [
    'What is a land search?',
    'It is an official check of a title. It shows who the registered owner is, and whether there is a caution or a bank charge on the land. In Nairobi it is done on Ardhisasa, the government’s land platform. Do one before you pay anything.',
  ],
  ALLIN = [
    'What does “a month, all in” mean?',
    'It is the rent and the service charge added together, so you can compare two spaces fairly. Each space on Halisi shows both figures on their own as well.',
  ],
  VAT = [
    'Is VAT added to the rent?',
    'It can be. Rent for business premises in Kenya can carry VAT when the landlord is registered for it, and rent for homes does not. Ask if the figure you were given includes it.',
  ],
  POWER = [
    'Do I need 3-phase power?',
    'Offices and small shops usually run on single phase. Machines, cold rooms, large kitchens and lifts usually need 3-phase. Look at the plate on your biggest machine, or ask your electrician.',
  ],
  LAWYER = [
    'Do I need an advocate to sign a lease?',
    'Yes, have your own advocate read it first. Halisi’s checks help you decide. They are not legal advice or a guarantee.',
  ];
export const TYPES = {
  Office: {
    title: 'Renting an office in Nairobi',
    text: 'Measure how people will sit before you measure the room. Then check the light, the lifts, the parking and what happens when the power goes.',
    list: [
      [
        'How much office space do I need?',
        'A common starting point is 80 to 120 sq ft for each person, with meeting rooms and a kitchen included. Ten people need about 800 to 1,200 sq ft. If half of your team works from home, you need less.',
      ],
      [
        'What should I check in an office?',
        'Go on a working day. Try the lift, the taps and the toilets. Ask how long the backup power runs and what it covers, which internet companies are already in the building, and how many parking places come with the floor.',
      ],
      CHECKS,
      VAT,
    ],
  },
  Godown: {
    title: 'Renting a godown in Nairobi',
    text: 'A godown is a warehouse. The floor area matters less than you think: height, doors, trucks and power decide if it works.',
    list: [
      [
        'What should I check in a godown?',
        'The height under the lowest beam, the size and number of the doors, if a truck can turn in the yard, how much weight the floor takes, if the roof leaks, and if there is 3-phase power. Go when it rains if you can.',
      ],
      [
        'What is a loading bay?',
        'A door made for trucks, often raised to the height of the truck’s floor so goods roll straight in. More bays means more trucks at the same time.',
      ],
      POWER,
      SEARCH,
    ],
  },
  Shop: {
    title: 'Renting a shop in Nairobi',
    text: 'Stand outside for an hour before you look inside. The people who walk past are what you are paying for.',
    list: [
      [
        'What should I check in a shop?',
        'Count the people who pass at the hours you will be open. Check that your sign can be seen from the road, that you may do your kind of business there, and that water, power and a toilet are ready.',
      ],
      [
        'What is goodwill?',
        'Money that some landlords or tenants ask for before you take over a shop, on top of the deposit. Ask what it is for, get it in writing, and ask your advocate before you pay.',
      ],
      CHECKS,
      ALLIN,
    ],
  },
};
export const GUIDE = [
  [
    'About Halisi',
    [
      [
        'What is Halisi Spaces?',
        'A place to find offices, godowns and shops to let in Kenya, starting in Nairobi. Our own team meets the owner, searches the title and visits each space before it goes up. Halisi is Swahili for genuine. It is made by Vora.',
      ],
      [
        'What do you check?',
        'Three things. The owner: ID, title deed and KRA PIN must match. The title: an official land search. The space: our team goes there, tests the power, measures and takes its own photos. We go back every 90 days, and a space we have not seen again comes off the site.',
      ],
      [
        'What does it cost to look for a space?',
        'Nothing. You can search, save, compare and ask to visit for free.',
      ],
      [
        'Can you look for a space for me?',
        'Yes. Tell us the kind of space, the size, the area and the most you will pay. We send only what fits.',
      ],
      [
        'How do I list my space?',
        'Press “Ask to be listed” and tell us where it is, how big it is and the rent. It is free to list. We call you, check the papers, visit and take the photos. We agree everything with you in writing first.',
      ],
    ],
  ],
  ['Before you pay anybody', [CHECKS, SEARCH, LAWYER, ALLIN, VAT]],
  [
    'Choosing the space',
    [
      TYPES.Office.list[0],
      TYPES.Office.list[1],
      TYPES.Godown.list[0],
      TYPES.Godown.list[1],
      TYPES.Shop.list[0],
      POWER,
      [
        'How do I turn square metres into square feet?',
        'Multiply by 10.764. So 100 square metres is about 1,076 sq ft. To go back, divide by 10.764.',
      ],
    ],
  ],
];
