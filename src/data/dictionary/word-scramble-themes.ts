export type WordScrambleCategoryId =
  | 'all'
  | 'us-states-cities'
  | 'american-food'
  | 'sports-recreation'
  | 'nature-wildlife'
  | 'everyday-english';

export type WordScrambleDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface WordScrambleCategory {
  id: WordScrambleCategoryId;
  label: string;
  shortLabel: string;
  pools: Record<WordScrambleDifficulty, string[]>;
}

export const WORD_SCRAMBLE_CATEGORIES: WordScrambleCategory[] = [
  {
    id: 'us-states-cities',
    label: 'US States & Cities',
    shortLabel: 'US States & Cities',
    pools: {
      Easy: [
        'IOWA', 'OHIO', 'UTAH', 'MAINE', 'IDAHO', 'TEXAS',
        'RENO', 'MESA', 'WACO', 'TULSA', 'MIAMI', 'TAMPA',
        'BOISE', 'OMAHA', 'FARGO', 'PROVO', 'PLANO', 'SALEM',
        'MACON', 'YUMA', 'HILO', 'AKRON', 'SITKA', 'ASPEN',
      ],
      Medium: [
        'ALASKA', 'HAWAII', 'OREGON', 'NEVADA', 'KANSAS', 'ALABAMA',
        'ARIZONA', 'FLORIDA', 'GEORGIA', 'INDIANA', 'MONTANA', 'VERMONT',
        'WYOMING', 'AUSTIN', 'BOSTON', 'DALLAS', 'DENVER', 'NEWARK',
        'TOLEDO', 'FRESNO', 'TUCSON', 'NAPLES', 'DAYTON', 'TACOMA',
        'ATLANTA', 'CHICAGO', 'DETROIT', 'HOUSTON', 'MEMPHIS', 'ORLANDO',
        'PHOENIX', 'RALEIGH', 'SEATTLE', 'WICHITA', 'SPOKANE', 'MADISON',
        'LINCOLN', 'NORFOLK', 'BUFFALO', 'LUBBOCK',
      ],
      Hard: [
        'ARKANSAS', 'COLORADO', 'DELAWARE', 'ILLINOIS', 'KENTUCKY', 'MARYLAND',
        'MICHIGAN', 'MISSOURI', 'NEBRASKA', 'OKLAHOMA', 'VIRGINIA', 'CALIFORNIA',
        'LOUISIANA', 'MINNESOTA', 'TENNESSEE', 'WISCONSIN', 'CONNECTICUT',
        'MASSACHUSETTS', 'MISSISSIPPI', 'PENNSYLVANIA', 'WASHINGTON',
        'COLUMBUS', 'HONOLULU', 'PORTLAND', 'RICHMOND', 'SAVANNAH', 'SYRACUSE',
        'GLENDALE', 'CHANDLER', 'SCOTTSDALE', 'CHARLOTTE', 'BALTIMORE',
        'CLEVELAND', 'MILWAUKEE', 'NASHVILLE', 'ANCHORAGE', 'CINCINNATI',
        'LOUISVILLE', 'PITTSBURGH', 'SACRAMENTO', 'ALEXANDRIA', 'JACKSONVILLE',
        'INDIANAPOLIS', 'PHILADELPHIA', 'MINNEAPOLIS', 'ALBUQUERQUE',
      ],
    },
  },
  {
    id: 'american-food',
    label: 'American Food',
    shortLabel: 'American Food',
    pools: {
      Easy: [
        'CORN', 'RIBS', 'TACO', 'CAKE', 'CHILI', 'GRAVY',
        'BAGEL', 'DONUT', 'FRIES', 'STEAK', 'PIZZA', 'TOAST',
        'BACON', 'APPLE', 'PEACH', 'PECAN', 'SALAD', 'CHIPS',
        'SALSA', 'WINGS', 'MELT', 'ROLLS', 'SYRUP', 'CIDER',
        'NACHO', 'ROAST', 'BERRY', 'CREAM',
      ],
      Medium: [
        'BURGER', 'WAFFLE', 'BISCUIT', 'MUFFIN', 'PRETZEL', 'BROWNIE',
        'COBBLER', 'BRISKET', 'CHOWDER', 'PANCAKE', 'POPCORN', 'PICKLES',
        'SUNDAE', 'COOKIE', 'REUBEN', 'GRILLED', 'ROASTED', 'SMOKED',
        'MUSTARD', 'KETCHUP', 'RELISH', 'CATFISH', 'LOBSTER', 'CUPCAKE',
        'PUMPKIN', 'AVOCADO', 'CHEDDAR', 'BOLOGNA', 'NOODLES', 'CHICKEN',
      ],
      Hard: [
        'BARBECUE', 'CORNBREAD', 'CHEESECAKE', 'SANDWICH', 'BLUEBERRY',
        'MILKSHAKE', 'MEATLOAF', 'PEPPERONI', 'COLESLAW', 'CRANBERRY',
        'SUCCOTASH', 'JAMBALAYA', 'CHEESESTEAK', 'CINNAMON', 'SOURDOUGH',
        'SHORTCAKE', 'MACARONI', 'GUACAMOLE', 'WATERMELON', 'STRAWBERRY',
        'BLACKBERRY', 'CHOCOLATE', 'BUTTERMILK', 'PEPPERMINT', 'CORNMEAL',
        'PINEAPPLE', 'TANGERINE', 'PISTACHIO', 'MOZZARELLA', 'MUSHROOM',
      ],
    },
  },
  {
    id: 'sports-recreation',
    label: 'Sports & Recreation',
    shortLabel: 'Sports',
    pools: {
      Easy: [
        'GOLF', 'SWIM', 'HIKE', 'BIKE', 'SURF', 'DUNK',
        'PASS', 'KICK', 'GOAL', 'RACE', 'JUMP', 'TEAM',
        'BALL', 'LANE', 'PUNT', 'CLUB', 'TURF', 'RING',
        'TRACK', 'FIELD', 'COACH', 'SCORE', 'MEDAL', 'PITCH',
      ],
      Medium: [
        'SOCCER', 'TENNIS', 'HOCKEY', 'BOXING', 'ROWING', 'DIVING',
        'KARATE', 'SPRINT', 'CYCLING', 'FISHING', 'CAMPING', 'JOGGING',
        'KAYAKING', 'BOWLING', 'SKATING', 'ARCHERY', 'FENCING', 'SURFING',
        'TACKLE', 'TROPHY', 'STADIUM', 'REFEREE', 'INNING', 'SKIING',
        'PITCHER', 'CATCHER', 'QUARTER', 'PLAYOFF', 'HIKING', 'BOATING',
      ],
      Hard: [
        'BASEBALL', 'FOOTBALL', 'SOFTBALL', 'LACROSSE', 'SWIMMING',
        'MARATHON', 'WRESTLING', 'BASKETBALL', 'VOLLEYBALL', 'BADMINTON',
        'PICKLEBALL', 'GYMNASTICS', 'SKATEBOARD', 'SNOWBOARD', 'TRIATHLON',
        'CHAMPION', 'TOURNAMENT', 'ATHLETICS', 'QUARTERBACK', 'TOUCHDOWN',
        'OUTFIELD', 'SHORTSTOP', 'FREESTYLE', 'BACKSTROKE', 'SCOREBOARD',
        'CHALLENGER', 'ADVENTURE', 'RECREATION', 'EQUESTRIAN', 'HALFTIME',
      ],
    },
  },
  {
    id: 'nature-wildlife',
    label: 'Nature & Wildlife',
    shortLabel: 'Nature',
    pools: {
      Easy: [
        'BEAR', 'DEER', 'WOLF', 'HAWK', 'EAGLE', 'MOOSE',
        'BISON', 'OTTER', 'DUCK', 'FROG', 'FISH', 'PINE',
        'FERN', 'LAKE', 'RIVER', 'CREEK', 'HILL', 'WOODS',
        'TRAIL', 'CLOUD', 'RAIN', 'SNOW', 'WIND', 'LEAF',
      ],
      Medium: [
        'FOREST', 'CANYON', 'VALLEY', 'MEADOW', 'PRAIRIE', 'GLACIER',
        'SUMMIT', 'DESERT', 'ISLAND', 'HARBOR', 'GEYSER', 'STREAM',
        'COUGAR', 'BOBCAT', 'COYOTE', 'BADGER', 'BEAVER', 'FALCON',
        'OSPREY', 'PELICAN', 'SALMON', 'TURTLE', 'RABBIT', 'SQUIRREL',
        'RACCOON', 'REDWOOD', 'SEQUOIA', 'MAPLE', 'WILLOW', 'CACTUS',
      ],
      Hard: [
        'MOUNTAIN', 'WATERFALL', 'EVERGREEN', 'WILDFLOWER', 'PINECONE',
        'RAINFOREST', 'GRASSLAND', 'WETLANDS', 'SHORELINE', 'TIMBERLINE',
        'ALLIGATOR', 'CARDINAL', 'CHIPMUNK', 'DRAGONFLY', 'BUTTERFLY',
        'HUMMINGBIRD', 'WOODPECKER', 'PORCUPINE', 'RATTLESNAKE', 'WOLVERINE',
        'ANTELOPE', 'JACKRABBIT', 'WILDERNESS', 'ECOSYSTEM', 'MIGRATION',
        'THUNDERSTORM', 'SUNFLOWER', 'BLUEBIRD', 'KINGFISHER', 'TORTOISE',
      ],
    },
  },
  {
    id: 'everyday-english',
    label: 'Everyday English',
    shortLabel: 'Everyday English',
    pools: {
      Easy: [
        'BOOK', 'DESK', 'LAMP', 'DOOR', 'CHAIR', 'TABLE',
        'CLOCK', 'PHONE', 'PAPER', 'SHIRT', 'SHOES', 'WATER',
        'BREAD', 'SMILE', 'LAUGH', 'MUSIC', 'HOUSE', 'STORE',
        'TRAIN', 'MONEY', 'WATCH', 'LIGHT', 'CLEAN', 'HAPPY',
      ],
      Medium: [
        'WINDOW', 'KITCHEN', 'GARDEN', 'OFFICE', 'SCHOOL', 'MARKET',
        'DINNER', 'COFFEE', 'JACKET', 'PENCIL', 'FOLDER', 'CAMERA',
        'TICKET', 'MIRROR', 'PILLOW', 'BOTTLE', 'BASKET', 'WALLET',
        'FRIEND', 'FAMILY', 'LETTER', 'PLANET', 'BRIGHT', 'SIMPLE',
        'HONEST', 'GENTLE', 'MODERN', 'ACTIVE', 'MORNING', 'EVENING',
      ],
      Hard: [
        'CALENDAR', 'NOTEBOOK', 'BACKPACK', 'UMBRELLA', 'ELEVATOR',
        'NEIGHBOR', 'HOSPITAL', 'LIBRARY', 'BREAKFAST', 'FURNITURE',
        'APARTMENT', 'TELEPHONE', 'COMPUTER', 'KEYBOARD', 'ENVELOPE',
        'SUITCASE', 'GROCERY', 'FESTIVAL', 'VACATION', 'HOMEWORK',
        'LANGUAGE', 'PRACTICE', 'PROGRESS', 'QUESTION', 'REMEMBER',
        'TOGETHER', 'TOMORROW', 'YESTERDAY', 'IMPORTANT', 'WONDERFUL',
      ],
    },
  },
];

// Deduplicate and sanitize all pools once at module load
for (const cat of WORD_SCRAMBLE_CATEGORIES) {
  for (const diff of ['Easy', 'Medium', 'Hard'] as WordScrambleDifficulty[]) {
    const seen = new Set<string>();
    cat.pools[diff] = cat.pools[diff]
      .map((w) => w.trim().toUpperCase())
      .filter((w) => /^[A-Z]{4,14}$/.test(w))
      .filter((w) => {
        if (seen.has(w)) return false;
        seen.add(w);
        return true;
      });
  }
}

export function getThemedWordPool(
  categoryId: WordScrambleCategoryId,
  difficulty: WordScrambleDifficulty
): string[] {
  if (categoryId === 'all') {
    const merged = new Set<string>();
    for (const cat of WORD_SCRAMBLE_CATEGORIES) {
      for (const w of cat.pools[difficulty]) {
        merged.add(w);
      }
    }
    return Array.from(merged);
  }
  const found = WORD_SCRAMBLE_CATEGORIES.find((c) => c.id === categoryId);
  return found ? found.pools[difficulty] : [];
}
