/**
 * America's temples of commerce and learning: the great companies at their headquarters, each with
 * a simplified mark of its logo, and the highest-ranked universities on their campuses.
 *
 * Headquarters are each company's official address as of 2025 (RECORD). The marks are drawn small and
 * simplified, as a map's sign for the company, not the trademark itself. The universities are the
 * top of the U.S. News national ranking for 2025–26, with their school colours (RECORD).
 */

export interface Company {
	id: string;
	en: string;
	/** The logo mark's key in logos.ts */
	logo: string;
	lon: number;
	lat: number;
	city: string;
	what: string;
	/** 1: the giants, shown from afar; 2: shown nearer; 3: close up */
	rank: 1 | 2 | 3;
	/** a founder in the pantheon, if any */
	god?: string;
}

export const COMPANIES: Company[] = [
	{ id: 'apple', en: 'Apple', logo: 'apple', lon: -122.0096, lat: 37.3349, city: 'Cupertino, CA', what: 'iPhone, Mac. The ring-shaped Apple Park.', rank: 1, god: 'jobs' },
	{ id: 'nvidia', en: 'Nvidia', logo: 'nvidia', lon: -121.9637, lat: 37.3706, city: 'Santa Clara, CA', what: 'The chips that train the world’s AI.', rank: 1, god: 'huang' },
	{ id: 'google', en: 'Google', logo: 'google', lon: -122.0841, lat: 37.422, city: 'Mountain View, CA', what: 'Search, YouTube, Android. The Googleplex.', rank: 1, god: 'page-brin' },
	{ id: 'meta', en: 'Meta', logo: 'meta', lon: -122.1484, lat: 37.4847, city: 'Menlo Park, CA', what: 'Facebook, Instagram, WhatsApp.', rank: 2, god: 'zuckerberg' },
	{ id: 'intel', en: 'Intel', logo: 'intel', lon: -121.9636, lat: 37.3875, city: 'Santa Clara, CA', what: 'The microprocessor that named Silicon Valley.', rank: 3 },
	{ id: 'hp', en: 'HP', logo: 'hp', lon: -122.1438, lat: 37.4127, city: 'Palo Alto, CA', what: 'Born in a Palo Alto garage, 1939.', rank: 3, god: 'hewlett-packard' },
	{ id: 'netflix', en: 'Netflix', logo: 'netflix', lon: -121.9583, lat: 37.2575, city: 'Los Gatos, CA', what: 'Streaming.', rank: 3 },
	{ id: 'salesforce', en: 'Salesforce', logo: 'salesforce', lon: -122.3969, lat: 37.7897, city: 'San Francisco, CA', what: 'Business software; the city’s tallest tower.', rank: 3 },
	{ id: 'chevron', en: 'Chevron', logo: 'chevron', lon: -95.3698, lat: 29.7604, city: 'Houston, TX', what: 'Oil and gas (moved from California, 2024).', rank: 2 },
	{ id: 'microsoft', en: 'Microsoft', logo: 'microsoft', lon: -122.1301, lat: 47.6423, city: 'Redmond, WA', what: 'Windows, Office, Azure.', rank: 1, god: 'gates' },
	{ id: 'amazon', en: 'Amazon', logo: 'amazon', lon: -122.3384, lat: 47.6154, city: 'Seattle, WA', what: 'The everything store and the cloud beneath the internet.', rank: 1, god: 'bezos' },
	{ id: 'starbucks', en: 'Starbucks', logo: 'starbucks', lon: -122.3355, lat: 47.5805, city: 'Seattle, WA', what: 'Coffee, from Pike Place, 1971.', rank: 3 },
	{ id: 'costco', en: 'Costco', logo: 'costco', lon: -122.0326, lat: 47.5301, city: 'Issaquah, WA', what: 'The warehouse club.', rank: 3 },
	{ id: 'boeing', en: 'Boeing', logo: 'boeing', lon: -77.0539, lat: 38.8816, city: 'Arlington, VA', what: 'Airliners; its great factory still at Everett, Washington.', rank: 2 },
	{ id: 'nike', en: 'Nike', logo: 'nike', lon: -122.8291, lat: 45.5087, city: 'Beaverton, OR', what: 'Shoes and the swoosh.', rank: 2 },
	{ id: 'disney', en: 'Disney', logo: 'disney', lon: -118.3215, lat: 34.1561, city: 'Burbank, CA', what: 'Mickey, the parks, Marvel, Star Wars.', rank: 1, god: 'disney' },
	{ id: 'warner', en: 'Warner Bros.', logo: 'warner', lon: -118.3398, lat: 34.1486, city: 'Burbank, CA', what: 'The shield; Bugs Bunny to Batman.', rank: 3 },
	{ id: 'paramount', en: 'Paramount', logo: 'paramount', lon: -118.3197, lat: 34.0838, city: 'Hollywood, CA', what: 'The mountain ringed with stars.', rank: 3 },
	{ id: 'tesla', en: 'Tesla', logo: 'tesla', lon: -97.6167, lat: 30.2222, city: 'Austin, TX', what: 'Electric cars; Giga Texas.', rank: 1, god: 'musk' },
	{ id: 'spacex', en: 'SpaceX', logo: 'spacex', lon: -97.1566, lat: 25.9971, city: 'Starbase, TX', what: 'Rockets that land; Starship’s launch site.', rank: 2, god: 'musk' },
	{ id: 'oracle', en: 'Oracle', logo: 'oracle', lon: -97.7, lat: 30.243, city: 'Austin, TX', what: 'Databases.', rank: 3 },
	{ id: 'dell', en: 'Dell', logo: 'dell', lon: -97.6789, lat: 30.4843, city: 'Round Rock, TX', what: 'Begun in a Texas dorm room, 1984.', rank: 3 },
	{ id: 'exxon', en: 'ExxonMobil', logo: 'exxon', lon: -95.4613, lat: 30.0702, city: 'Spring, TX', what: 'Oil: Standard Oil’s largest heir.', rank: 1, god: 'rockefeller' },
	{ id: 'att', en: 'AT&T', logo: 'att', lon: -96.7979, lat: 32.7792, city: 'Dallas, TX', what: 'Bell’s telephone company.', rank: 3 },
	{ id: 'walmart', en: 'Walmart', logo: 'walmart', lon: -94.2185, lat: 36.3646, city: 'Bentonville, AR', what: 'The largest company on earth by revenue.', rank: 1, god: 'walton' },
	{ id: 'berkshire', en: 'Berkshire Hathaway', logo: 'berkshire', lon: -95.9387, lat: 41.2617, city: 'Omaha, NE', what: 'A conglomerate run from one plain office floor.', rank: 1, god: 'buffett' },
	{ id: 'deere', en: 'John Deere', logo: 'deere', lon: -90.4721, lat: 41.4887, city: 'Moline, IL', what: 'The green tractors of the Corn Belt.', rank: 2 },
	{ id: 'mcdonalds', en: 'McDonald’s', logo: 'mcdonalds', lon: -87.6529, lat: 41.8868, city: 'Chicago, IL', what: 'The golden arches.', rank: 1, god: 'kroc' },
	{ id: 'target', en: 'Target', logo: 'target', lon: -93.2737, lat: 44.9753, city: 'Minneapolis, MN', what: 'The bullseye.', rank: 3 },
	{ id: 'anheuser', en: 'Anheuser-Busch', logo: 'anheuser', lon: -90.2134, lat: 38.5985, city: 'St Louis, MO', what: 'Budweiser and the Clydesdales.', rank: 3 },
	{ id: 'harley', en: 'Harley-Davidson', logo: 'harley', lon: -87.9617, lat: 43.0477, city: 'Milwaukee, WI', what: 'The motorcycle.', rank: 3 },
	{ id: 'kfc', en: 'KFC', logo: 'kfc', lon: -85.67, lat: 38.2, city: 'Louisville, KY', what: 'Kentucky Fried Chicken; eleven herbs and spices.', rank: 1, god: 'sanders' },
	{ id: 'fedex', en: 'FedEx', logo: 'fedex', lon: -89.8094, lat: 35.0897, city: 'Memphis, TN', what: 'The overnight hub, the busiest cargo airport in the land.', rank: 3 },
	{ id: 'ford', en: 'Ford', logo: 'ford', lon: -83.2104, lat: 42.3149, city: 'Dearborn, MI', what: 'The Model T, the moving assembly line.', rank: 1, god: 'ford' },
	{ id: 'gm', en: 'General Motors', logo: 'gm', lon: -83.0398, lat: 42.3293, city: 'Detroit, MI', what: 'The Renaissance Center.', rank: 2 },
	{ id: 'pg', en: 'Procter & Gamble', logo: 'pg', lon: -84.5072, lat: 39.1031, city: 'Cincinnati, OH', what: 'Soap, Tide, Pampers.', rank: 3 },
	{ id: 'cocacola', en: 'Coca-Cola', logo: 'cocacola', lon: -84.3963, lat: 33.7713, city: 'Atlanta, GA', what: 'The secret formula, in a vault.', rank: 1 },
	{ id: 'delta', en: 'Delta', logo: 'delta', lon: -84.4277, lat: 33.6407, city: 'Atlanta, GA', what: 'The airline of the world’s busiest airport.', rank: 3 },
	{ id: 'homedepot', en: 'The Home Depot', logo: 'homedepot', lon: -84.4743, lat: 33.8653, city: 'Atlanta, GA', what: 'Hardware.', rank: 3 },
	{ id: 'ups', en: 'UPS', logo: 'ups', lon: -84.3527, lat: 33.9235, city: 'Atlanta, GA', what: 'The brown trucks.', rank: 3 },
	{ id: 'bofa', en: 'Bank of America', logo: 'bofa', lon: -80.8431, lat: 35.2271, city: 'Charlotte, NC', what: 'The second-largest bank.', rank: 3 },
	{ id: 'hershey', en: 'Hershey’s', logo: 'hershey', lon: -76.6502, lat: 40.2859, city: 'Hershey, PA', what: 'The Kiss; a whole town built for chocolate.', rank: 2, god: 'hershey' },
	{ id: 'jpmorgan', en: 'JPMorgan Chase', logo: 'jpmorgan', lon: -73.9755, lat: 40.7557, city: 'New York, NY', what: 'The largest bank in the land.', rank: 1, god: 'morgan' },
	{ id: 'goldman', en: 'Goldman Sachs', logo: 'goldman', lon: -74.0144, lat: 40.7146, city: 'New York, NY', what: 'Investment banking.', rank: 3 },
	{ id: 'ibm', en: 'IBM', logo: 'ibm', lon: -73.7207, lat: 41.1084, city: 'Armonk, NY', what: 'Big Blue: punch cards to mainframes.', rank: 2 },
	{ id: 'pepsi', en: 'PepsiCo', logo: 'pepsi', lon: -73.6982, lat: 41.0332, city: 'Purchase, NY', what: 'Pepsi, Lay’s, Gatorade.', rank: 3 },
	{ id: 'pfizer', en: 'Pfizer', logo: 'pfizer', lon: -74.0094, lat: 40.7489, city: 'New York, NY', what: 'Medicine.', rank: 3 },
	{ id: 'jnj', en: 'Johnson & Johnson', logo: 'jnj', lon: -74.4434, lat: 40.4949, city: 'New Brunswick, NJ', what: 'Band-Aids to vaccines.', rank: 3 },
	{ id: 'ge', en: 'GE', logo: 'ge', lon: -71.0551, lat: 42.3514, city: 'Boston, MA', what: 'Edison’s own company, 1892.', rank: 2, god: 'edison' }
];

export interface University {
	id: string;
	en: string;
	/** a short mark on its shield */
	mark: string;
	color: string;
	/** the second school colour, for the shield's edge */
	edge: string;
	lon: number;
	lat: number;
	city: string;
	/** U.S. News national rank, 2025–26 (ties share a number) */
	rank: number;
	founded: number;
}

export const UNIVERSITIES: University[] = [
	{ id: 'princeton', en: 'Princeton', mark: 'P', color: '#e77500', edge: '#121212', lon: -74.6551, lat: 40.3431, city: 'Princeton, NJ', rank: 1, founded: 1746 },
	{ id: 'mit', en: 'MIT', mark: 'MIT', color: '#a31f34', edge: '#8a8b8c', lon: -71.0942, lat: 42.3601, city: 'Cambridge, MA', rank: 2, founded: 1861 },
	{ id: 'harvard', en: 'Harvard', mark: 'VE RI TAS', color: '#a51c30', edge: '#1e1e1e', lon: -71.1167, lat: 42.377, city: 'Cambridge, MA', rank: 3, founded: 1636 },
	{ id: 'stanford', en: 'Stanford', mark: 'S', color: '#8c1515', edge: '#ffffff', lon: -122.1697, lat: 37.4275, city: 'Stanford, CA', rank: 4, founded: 1885 },
	{ id: 'yale', en: 'Yale', mark: 'Y', color: '#00356b', edge: '#ffffff', lon: -72.9223, lat: 41.3163, city: 'New Haven, CT', rank: 5, founded: 1701 },
	{ id: 'caltech', en: 'Caltech', mark: 'CT', color: '#ff6c0c', edge: '#ffffff', lon: -118.1253, lat: 34.1377, city: 'Pasadena, CA', rank: 6, founded: 1891 },
	{ id: 'duke', en: 'Duke', mark: 'D', color: '#012169', edge: '#ffffff', lon: -78.9382, lat: 36.0014, city: 'Durham, NC', rank: 7, founded: 1838 },
	{ id: 'jhu', en: 'Johns Hopkins', mark: 'JH', color: '#002d72', edge: '#68ace5', lon: -76.6205, lat: 39.3299, city: 'Baltimore, MD', rank: 7, founded: 1876 },
	{ id: 'northwestern', en: 'Northwestern', mark: 'N', color: '#4e2a84', edge: '#ffffff', lon: -87.6753, lat: 42.0565, city: 'Evanston, IL', rank: 7, founded: 1851 },
	{ id: 'penn', en: 'Penn', mark: 'P', color: '#011f5b', edge: '#990000', lon: -75.1932, lat: 39.9522, city: 'Philadelphia, PA', rank: 10, founded: 1740 },
	{ id: 'cornell', en: 'Cornell', mark: 'C', color: '#b31b1b', edge: '#ffffff', lon: -76.4735, lat: 42.4534, city: 'Ithaca, NY', rank: 11, founded: 1865 },
	{ id: 'uchicago', en: 'UChicago', mark: 'C', color: '#800000', edge: '#ffffff', lon: -87.5987, lat: 41.7886, city: 'Chicago, IL', rank: 11, founded: 1890 },
	{ id: 'brown', en: 'Brown', mark: 'B', color: '#4e3629', edge: '#c00404', lon: -71.4025, lat: 41.8268, city: 'Providence, RI', rank: 13, founded: 1764 },
	{ id: 'columbia', en: 'Columbia', mark: 'C', color: '#1d4f91', edge: '#b9d9eb', lon: -73.9626, lat: 40.8075, city: 'New York, NY', rank: 13, founded: 1754 },
	{ id: 'dartmouth', en: 'Dartmouth', mark: 'D', color: '#00693e', edge: '#ffffff', lon: -72.2887, lat: 43.7044, city: 'Hanover, NH', rank: 15, founded: 1769 },
	{ id: 'ucla', en: 'UCLA', mark: 'UCLA', color: '#2774ae', edge: '#ffd100', lon: -118.4452, lat: 34.0689, city: 'Los Angeles, CA', rank: 15, founded: 1919 },
	{ id: 'berkeley', en: 'Berkeley', mark: 'Cal', color: '#003262', edge: '#fdb515', lon: -122.2585, lat: 37.8719, city: 'Berkeley, CA', rank: 17, founded: 1868 },
	{ id: 'rice', en: 'Rice', mark: 'R', color: '#00205b', edge: '#7c7e7f', lon: -95.4018, lat: 29.7174, city: 'Houston, TX', rank: 17, founded: 1912 },
	{ id: 'notre-dame', en: 'Notre Dame', mark: 'ND', color: '#0c2340', edge: '#c99700', lon: -86.2353, lat: 41.7052, city: 'Notre Dame, IN', rank: 20, founded: 1842 },
	{ id: 'vanderbilt', en: 'Vanderbilt', mark: 'V', color: '#1c1c1c', edge: '#cfae70', lon: -86.8027, lat: 36.1447, city: 'Nashville, TN', rank: 17, founded: 1873 },
	{ id: 'cmu', en: 'Carnegie Mellon', mark: 'CMU', color: '#c41230', edge: '#6d6e71', lon: -79.9428, lat: 40.4433, city: 'Pittsburgh, PA', rank: 20, founded: 1900 },
	{ id: 'michigan', en: 'Michigan', mark: 'M', color: '#00274c', edge: '#ffcb05', lon: -83.7382, lat: 42.278, city: 'Ann Arbor, MI', rank: 20, founded: 1817 },
	{ id: 'washu', en: 'WashU', mark: 'W', color: '#a51417', edge: '#007360', lon: -90.3108, lat: 38.6488, city: 'St Louis, MO', rank: 20, founded: 1853 },
	{ id: 'emory', en: 'Emory', mark: 'E', color: '#012169', edge: '#f2a900', lon: -84.3233, lat: 33.7925, city: 'Atlanta, GA', rank: 24, founded: 1836 },
	{ id: 'georgetown', en: 'Georgetown', mark: 'G', color: '#041e42', edge: '#63666a', lon: -77.0723, lat: 38.9076, city: 'Washington, DC', rank: 24, founded: 1789 },
	{ id: 'uva', en: 'Virginia', mark: 'V', color: '#232d4b', edge: '#e57200', lon: -78.5079, lat: 38.0336, city: 'Charlottesville, VA', rank: 24, founded: 1819 },
	{ id: 'unc', en: 'North Carolina', mark: 'NC', color: '#4b9cd3', edge: '#13294b', lon: -79.0469, lat: 35.9049, city: 'Chapel Hill, NC', rank: 27, founded: 1789 },
	{ id: 'usc', en: 'USC', mark: 'SC', color: '#990000', edge: '#ffc72c', lon: -118.2851, lat: 34.0224, city: 'Los Angeles, CA', rank: 27, founded: 1880 },
	{ id: 'gatech', en: 'Georgia Tech', mark: 'GT', color: '#003057', edge: '#b3a369', lon: -84.3963, lat: 33.7756, city: 'Atlanta, GA', rank: 33, founded: 1885 },
	{ id: 'ut-austin', en: 'UT Austin', mark: 'UT', color: '#bf5700', edge: '#ffffff', lon: -97.7341, lat: 30.2849, city: 'Austin, TX', rank: 30, founded: 1883 },
	{ id: 'uw', en: 'Washington', mark: 'W', color: '#4b2e83', edge: '#b7a57a', lon: -122.3035, lat: 47.6553, city: 'Seattle, WA', rank: 46, founded: 1861 },
	{ id: 'west-point', en: 'West Point', mark: 'USMA', color: '#1c1c1c', edge: '#d4bf91', lon: -73.9565, lat: 41.3915, city: 'West Point, NY', rank: 0, founded: 1802 }
];
