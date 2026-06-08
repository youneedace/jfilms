// Nextdoor-Style Emoji-Free Mock Data for SpursVerse

export const initialPosts = [
  {
    id: 1,
    author: {
      name: "Giana Bergson",
      handle: "@giana_bergson",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
      role: "Alamo Heights Representative",
      reputation: 1250,
      isVerifiedBusiness: false,
      badge: "Neighborhood Guide"
    },
    category: "General",
    content: "Beautiful weather in Alamo Heights this morning. I am organizing a community walking group next Saturday starting from the library. Let me know if you are interested in joining.",
    likesCount: 14,
    hasLiked: false,
    repostsCount: 2,
    hasReposted: false,
    bookmarksCount: 3,
    hasBookmarked: false,
    tags: ["#AlamoHeights", "#WalkingGroup"],
    location: "Alamo Heights",
    comments: [
      {
        id: 101,
        author: {
          name: "John Davis",
          handle: "@john_davis_sa",
          avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
        },
        content: "I am definitely interested. What time are you planning to start?",
        createdAt: "Yesterday at 09:20 AM"
      },
      {
        id: 102,
        author: {
          name: "Karen Smith",
          handle: "@karen_smith_ah",
          avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80"
        },
        content: "Count me in. The library parking lot is a great meeting point.",
        createdAt: "Yesterday at 09:45 AM"
      }
    ],
    createdAt: "Yesterday at 09:05 AM"
  },
  {
    id: 2,
    author: {
      name: "Zain Gouse",
      handle: "@zain_gouse",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
      role: "Stone Oak Business Lead",
      reputation: 2400,
      isVerifiedBusiness: true,
      badge: "Local Sponsor"
    },
    category: "Recommendation",
    content: "Looking for the best sports bar in the Stone Oak or Downtown area to watch the upcoming away games. Somewhere family-friendly with good outdoor seating. Any recommendations?",
    likesCount: 8,
    hasLiked: false,
    repostsCount: 1,
    hasReposted: false,
    bookmarksCount: 2,
    hasBookmarked: false,
    tags: ["#Recommendations", "#SportsBar", "#StoneOak"],
    location: "Stone Oak",
    comments: [
      {
        id: 201,
        author: {
          name: "Marcus Miller",
          handle: "@marcus_miller_sa",
          avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=80"
        },
        content: "I highly recommend the Spurs Bar and Grill near the arena. Great screens, huge outdoor patio, and they always have game day specials.",
        createdAt: "Yesterday at 10:15 AM"
      }
    ],
    createdAt: "Yesterday at 10:01 AM"
  },
  {
    id: 3,
    author: {
      name: "Community Alert",
      handle: "@community_alert",
      avatarUrl: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80",
      role: "Safety Moderator",
      reputation: 980,
      isVerifiedBusiness: false,
      badge: "Safety Admin"
    },
    category: "Community Update",
    content: "Road closure alert: Main Avenue in Downtown San Antonio will be closed for the annual street festival this weekend. Plan detour routes accordingly.",
    likesCount: 25,
    hasLiked: false,
    repostsCount: 12,
    hasReposted: false,
    bookmarksCount: 5,
    hasBookmarked: false,
    tags: ["#RoadClosure", "#DowntownSA", "#Notice"],
    location: "Downtown San Antonio",
    comments: [],
    createdAt: "6 hours ago"
  },
  {
    id: 4,
    author: {
      name: "David H.",
      handle: "@david_h_helotes",
      avatarUrl: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100&auto=format&fit=crop&q=80",
      role: "Helotes Resident",
      reputation: 150,
      isVerifiedBusiness: false,
      badge: "Active Neighbor"
    },
    category: "Lost & Found",
    content: "Found a set of keys near the Helotes City Park trail entrance. They have a black leather strap and a car remote key. Please message me if you think they are yours.",
    image: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&auto=format&fit=crop&q=80",
    likesCount: 5,
    hasLiked: false,
    repostsCount: 0,
    hasReposted: false,
    bookmarksCount: 1,
    hasBookmarked: false,
    tags: ["#LostKeys", "#HelotesPark"],
    location: "Helotes",
    comments: [],
    createdAt: "8 hours ago"
  }
];

export const initialNews = [
  {
    id: 1,
    title: "San Antonio Downtown Development Project Announced",
    summary: "The City of San Antonio today announced a landmark urban renewal plan to build new green plazas, pedestrian pathways, and improve public transit links surrounding the center area.",
    image: "https://images.unsplash.com/photo-1540747737956-3787293ac267?w=600&auto=format&fit=crop&q=60",
    category: "Local News",
    time: "3 hours ago",
    readTime: "3 min read"
  },
  {
    id: 2,
    title: "Neighborhood Clean-Up Day Scheduled for Schertz",
    summary: "Volunteers will gather this Saturday at the Schertz Civic Center to clean local parks and waterways. Garbage bags, safety vests, and lunch will be provided to all helpers.",
    image: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=60",
    category: "Community Event",
    time: "1 day ago",
    readTime: "5 min read"
  }
];

export const initialGames = [
  {
    id: "g1",
    status: "UPCOMING",
    opponent: "Los Angeles Lakers",
    opponentShort: "LAL",
    opponentLogo: "L",
    date: "Tonight",
    time: "7:30 PM CST",
    arena: "Frost Bank Center, San Antonio",
    broadcast: "ESPN / Bally Sports SW",
    predictions: {
      spursWinPercent: 68,
      wembyBlocksOverUnder: 4.5,
      userVotedWin: null,
      userVotedBlocks: null
    },
    mvpVoting: {
      candidates: [
        { name: "Victor Wembanyama", votes: 342 },
        { name: "Devin Vassell", votes: 120 }
      ],
      userVotedCandidate: null
    }
  }
];

// Seeded local businesses (deals/vouchers maps)
export const initialDeals = [
  {
    id: "b1",
    name: "Alamo Tacos",
    location: "Downtown San Antonio",
    offer: "Get 15% off any taco platter for verified neighborhood residents.",
    code: "ALAMO-TACOS-15",
    verified: true,
    lat: 42,
    lng: 48,
    type: "food",
    address: "210 Alamo Plaza, San Antonio, TX 78205",
    distance: "1.2 mi away",
    phone: "210-555-0192",
    hours: "7:00 AM - 9:00 PM",
    reviews: [
      { author: "@john_davis_sa", text: "Best breakfast tacos in the downtown area. Quick service.", stars: 5 }
    ]
  },
  {
    id: "b2",
    name: "Spurs Bar and Grill",
    location: "Frost Bank Center",
    offer: "Complimentary appetizer during local away games with check-in.",
    code: "SPURS-GRILL-COMP",
    verified: true,
    lat: 68,
    lng: 38,
    type: "bar",
    address: "1 Spurs Lane, San Antonio, TX 78219",
    distance: "0.8 mi away",
    phone: "210-555-0145",
    hours: "11:00 AM - 11:00 PM",
    reviews: [
      { author: "@marcus_miller_sa", text: "Great screens, friendly staff, excellent game day options.", stars: 5 }
    ]
  },
  {
    id: "b3",
    name: "Boerne Plumbing Services",
    location: "Boerne",
    offer: "No service call fee for local neighborhood heating/cooling checks.",
    code: "BOERNE-PLUMB-FREE",
    verified: true,
    lat: 38,
    lng: 62,
    type: "service",
    address: "418 Main St, Boerne, TX 78006",
    distance: "4.5 mi away",
    phone: "830-555-0188",
    hours: "8:00 AM - 5:00 PM",
    reviews: [
      { author: "@karen_smith_ah", text: "Highly professional, prompt response on a weekend leak repair.", stars: 5 }
    ]
  },
  {
    id: "b4",
    name: "Westwood Electrics",
    location: "Cable-Westwood",
    offer: "Free home electrical safety inspection with any light fixture installation.",
    code: "WESTWOOD-ELEC-SAFE",
    verified: true,
    lat: 44,
    lng: 68,
    type: "service",
    address: "434 Cable St, San Antonio, TX 78227",
    distance: "0.4 mi away",
    phone: "210-555-0177",
    hours: "8:00 AM - 6:00 PM",
    reviews: []
  }
];

export const initialContributors = [
  { rank: 1, name: "FiestaSpur", points: 8450, role: "Stone Oak Moderator", avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80", badge: "Community Leader" },
  { rank: 2, name: "Marcus Miller", points: 7200, role: "Downtown Coordinator", avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=80", badge: "Helotes Champion" }
];

export const initialMessages = [
  {
    id: 1,
    sender: {
      name: "FiestaSpur",
      handle: "@fiesta_spur",
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80"
    },
    lastMessage: "Are you attending the neighborhood clean-up day this weekend?",
    time: "2:15 PM",
    unread: true,
    conversation: [
      { sender: "FiestaSpur", text: "Hello! I saw your post on the Downtown development project.", time: "1:45 PM" },
      { sender: "You", text: "Hi! Yes, I think it will be great for the community pathways.", time: "1:52 PM" },
      { sender: "FiestaSpur", text: "Are you attending the neighborhood clean-up day this weekend?", time: "2:15 PM" }
    ]
  },
  {
    id: 2,
    sender: {
      name: "John Davis",
      handle: "@john_davis_sa",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
    },
    lastMessage: "I saw the keys you found, let me check with my neighbor who lost theirs.",
    time: "Yesterday",
    unread: false,
    conversation: [
      { sender: "You", text: "Did anyone lose a set of keys near Helotes park?", time: "Yesterday 4:10 PM" },
      { sender: "John Davis", text: "I saw the keys you found, let me check with my neighbor who lost theirs.", time: "Yesterday 4:20 PM" }
    ]
  }
];

export const initialMarketplaceItems = [
  {
    id: "m1",
    title: "Custom Spurs Cruiser Skateboard",
    price: 85,
    category: "Sports & Outdoors",
    description: "Brand new custom skateboard with silver and black decals. Perfect for skating around Helotes or Downtown parks.",
    image: "https://images.unsplash.com/photo-1547447134-cd3f5c716030?w=400&auto=format&fit=crop&q=80",
    seller: "@marcus_miller_sa",
    location: "Downtown San Antonio",
    distance: "1.5 mi away"
  },
  {
    id: "m2",
    title: "Vintage 1999 Championship T-Shirt",
    price: 40,
    category: "Clothing",
    description: "Excellent condition vintage t-shirt, size L. Original print from the 1999 championship run.",
    image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=400&auto=format&fit=crop&q=80",
    seller: "@fiesta_spur",
    location: "Stone Oak",
    distance: "2.8 mi away"
  },
  {
    id: "m3",
    title: "Victor Wembanyama Framed Photo",
    price: 150,
    category: "Collectibles",
    description: "Framed and high-quality printed draft night photo of Victor Wembanyama. Limited edition print.",
    image: "https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?w=400&auto=format&fit=crop&q=80",
    seller: "@giana_bergson",
    location: "Alamo Heights",
    distance: "3.1 mi away"
  },
  {
    id: "m4",
    title: "Spurs vs Lakers Game Tickets",
    price: 120,
    category: "Tickets",
    description: "Two tickets side-by-side in Section 212. Unable to attend due to work schedule conflict.",
    image: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=400&auto=format&fit=crop&q=80",
    seller: "@john_davis_sa",
    location: "Helotes",
    distance: "0.9 mi away"
  }
];
