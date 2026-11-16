// Fictional variety for the large demonstration, not demographic evidence.
const givenNames = [
  'Alex', 'Grace', 'Henry', 'Ruth', 'Daniel', 'Esther', 'Sam', 'Rose', 'Peter', 'Joy', 'David', 'Anna',
  'Aaron', 'Abel', 'Abigail', 'Adam', 'Adrian', 'Agnes', 'Aisha', 'Alan', 'Albert', 'Alice', 'Amelia',
  'Andrew', 'Angela', 'Anthony', 'Arthur', 'Audrey', 'Benjamin', 'Bernadette', 'Beth', 'Brian', 'Caleb',
  'Caroline', 'Catherine', 'Charles', 'Charlotte', 'Chloe', 'Christopher', 'Clara', 'Clement', 'Colin',
  'Daisy', 'Damian', 'Deborah', 'Dennis', 'Diana', 'Dominic', 'Dorothy', 'Duncan', 'Edith', 'Edward',
  'Eleanor', 'Elizabeth', 'Ellen', 'Emilia', 'Emily', 'Emma', 'Eric', 'Ethan', 'Eunice', 'Evan', 'Evelyn',
  'Faith', 'Felix', 'Fiona', 'Florence', 'Frances', 'Francis', 'Gabriel', 'George', 'Gerald', 'Gilbert',
  'Gloria', 'Hannah', 'Harriet', 'Hazel', 'Helen', 'Hope', 'Hugh', 'Ian', 'Irene', 'Isaac', 'Isabel',
  'Ivan', 'Jack', 'Jacob', 'James', 'Jane', 'Janet', 'Jasmine', 'Jean', 'Jennifer', 'Jessica', 'Joan',
  'Joel', 'John', 'Jonathan', 'Joseph', 'Joshua', 'Judith', 'Julia', 'Juliet', 'Justin', 'Karen', 'Kate',
  'Kenneth', 'Kevin', 'Laura', 'Lawrence', 'Leah', 'Leon', 'Leonard', 'Lillian', 'Lily', 'Linda', 'Lois',
  'Louis', 'Louise', 'Lucas', 'Lucy', 'Lydia', 'Mabel', 'Marcus', 'Margaret', 'Maria', 'Marian', 'Mark',
  'Martha', 'Martin', 'Mary', 'Matthew', 'Maurice', 'Michael', 'Miriam', 'Monica', 'Naomi', 'Natalie',
  'Nathan', 'Nicholas', 'Noah', 'Nora', 'Oliver', 'Olivia', 'Oscar', 'Owen', 'Pamela', 'Patricia',
  'Patrick', 'Paul', 'Paula', 'Penelope', 'Philip', 'Phoebe', 'Rachel', 'Raymond', 'Rebecca', 'Richard',
  'Robert', 'Robin', 'Roger', 'Ronald', 'Rosa', 'Ruby', 'Rufus', 'Russell', 'Sally', 'Sarah', 'Seth',
  'Sharon', 'Simon', 'Sophia', 'Stanley', 'Stephen', 'Stella', 'Susan', 'Sylvia', 'Teresa', 'Theodore',
  'Thomas', 'Timothy', 'Tobias', 'Victor', 'Victoria', 'Vincent', 'Violet', 'Walter', 'Wendy', 'William',
  'Zachary', 'Zoe',
];

export const OVERSEAS_RESIDENCES = [
  'Nairobi, Kenya', 'Mombasa, Kenya', 'Kigali, Rwanda', 'Dar es Salaam, Tanzania',
  'Addis Ababa, Ethiopia', 'Johannesburg, South Africa', 'Cape Town, South Africa',
  'Accra, Ghana', 'Lagos, Nigeria', 'Dakar, Senegal', 'Cairo, Egypt', 'Casablanca, Morocco',
  'London, United Kingdom', 'Manchester, United Kingdom', 'Edinburgh, United Kingdom',
  'Dublin, Ireland', 'Paris, France', 'Lyon, France', 'Berlin, Germany', 'Hamburg, Germany',
  'Amsterdam, Netherlands', 'Brussels, Belgium', 'Stockholm, Sweden', 'Oslo, Norway',
  'Copenhagen, Denmark', 'Madrid, Spain', 'Lisbon, Portugal', 'Rome, Italy', 'Warsaw, Poland',
  'Toronto, Canada', 'Vancouver, Canada', 'Montreal, Canada', 'New York City, United States',
  'Chicago, United States', 'Seattle, United States', 'Atlanta, United States',
  'Mexico City, Mexico', 'São Paulo, Brazil', 'Rio de Janeiro, Brazil', 'Buenos Aires, Argentina',
  'Santiago, Chile', 'Bogotá, Colombia', 'Lima, Peru', 'Tokyo, Japan', 'Osaka, Japan',
  'Seoul, South Korea', 'Mumbai, India', 'Delhi, India', 'Singapore, Singapore',
  'Manila, Philippines', 'Kuala Lumpur, Malaysia', 'Bangkok, Thailand', 'Dubai, United Arab Emirates',
  'Doha, Qatar', 'Sydney, Australia', 'Melbourne, Australia', 'Brisbane, Australia',
  'Auckland, New Zealand', 'Wellington, New Zealand',
];

export function populationNamePicker(components: readonly string[], reserved: string[]) {
  const used = new Set(reserved.map(name => name.toLowerCase()));
  let cursor = 0;
  return () => {
    while (cursor < givenNames.length * components.length) {
      const given = cursor % givenNames.length;
      const component = (Math.floor(cursor / givenNames.length) + given * 7) % components.length;
      cursor++;
      const name = `${givenNames[given]} ${components[component]}`;
      if (used.has(name.toLowerCase())) continue;
      used.add(name.toLowerCase());
      return name;
    }
    throw new Error('The Population name catalogue is too small for this baseline.');
  };
}

export function populationResidence(index: number, ugandaPlaces: string[]) {
  if (index % 5 === 0) return ugandaPlaces[Math.floor(index / 5) % ugandaPlaces.length];
  const overseasIndex = index - Math.floor(index / 5) - 1;
  return OVERSEAS_RESIDENCES[overseasIndex % OVERSEAS_RESIDENCES.length];
}
