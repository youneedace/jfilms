export const movies = [
  {
    id: 1,
    title: "The Dark Knight",
    year: 2008,
    rating: 9.0,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    description: "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests.",
    tmdbId: 155,
    isVIP: false,
    type: "movie"
  },
  {
    id: 2,
    title: "Inception",
    year: 2010,
    rating: 8.8,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
    description: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea.",
    tmdbId: 27205,
    isVIP: true,
    type: "movie"
  },
  {
    id: 3,
    title: "Interstellar",
    year: 2014,
    rating: 8.6,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    description: "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival.",
    tmdbId: 157336,
    isVIP: false,
    type: "movie"
  },
  {
    id: 4,
    title: "The Matrix",
    year: 1999,
    rating: 8.7,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg",
    description: "A computer hacker learns from mysterious rebels about the true nature of his reality and his role in the war against its controllers.",
    tmdbId: 603,
    isVIP: false,
    type: "movie"
  },
  {
    id: 5,
    title: "Pulp Fiction",
    year: 1994,
    rating: 8.9,
    quality: "720p",
    poster: "https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg",
    description: "The lives of two mob hitmen, a boxer, a gangster and his wife intertwine in four tales of violence and redemption.",
    tmdbId: 680,
    isVIP: true,
    type: "movie"
  },
  {
    id: 6,
    title: "Fight Club",
    year: 1999,
    rating: 8.8,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",
    description: "An insomniac office worker and a devil-may-care soap maker form an underground fight club.",
    tmdbId: 550,
    isVIP: false,
    type: "movie"
  },
  {
    id: 7,
    title: "Forrest Gump",
    year: 1994,
    rating: 8.8,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg",
    description: "The presidencies of Kennedy and Johnson, the Vietnam War, and other historical events unfold from the perspective of an Alabama man.",
    tmdbId: 13,
    isVIP: false,
    type: "movie"
  },
  {
    id: 8,
    title: "The Shawshank Redemption",
    year: 1994,
    rating: 9.3,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg",
    description: "Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.",
    tmdbId: 278,
    isVIP: true,
    type: "movie"
  }
];

export const tvShows = [
  {
    id: 101,
    title: "Breaking Bad",
    year: 2008,
    rating: 9.5,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg",
    description: "A high school chemistry teacher turned methamphetamine producer partners with a former student.",
    tmdbId: 1396,
    isVIP: false,
    type: "tvshow",
    seasons: 5
  },
  {
    id: 102,
    title: "Game of Thrones",
    year: 2011,
    rating: 9.3,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg",
    description: "Nine noble families fight for control over the lands of Westeros, while an ancient enemy returns.",
    tmdbId: 1399,
    isVIP: true,
    type: "tvshow",
    seasons: 8
  },
  {
    id: 103,
    title: "Stranger Things",
    year: 2016,
    rating: 8.7,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",
    description: "When a young boy disappears, his mother, a police chief and his friends must confront terrifying supernatural forces.",
    tmdbId: 66732,
    isVIP: false,
    type: "tvshow",
    seasons: 4
  },
  {
    id: 104,
    title: "The Last of Us",
    year: 2023,
    rating: 8.9,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg",
    description: "After a global pandemic destroys civilization, a hardened survivor takes charge of a 14-year-old girl.",
    tmdbId: 100088,
    isVIP: true,
    type: "tvshow",
    seasons: 1
  }
];

export const episodes = [
  {
    id: 201,
    title: "Pilot",
    show: "Breaking Bad",
    season: 1,
    episode: 1,
    rating: 8.9,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg",
    description: "A struggling high school chemistry teacher is diagnosed with inoperable lung cancer.",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    isVIP: false,
    type: "episode"
  },
  {
    id: 202,
    title: "Winter Is Coming",
    show: "Game of Thrones",
    season: 1,
    episode: 1,
    rating: 9.0,
    quality: "1080p",
    poster: "https://image.tmdb.org/t/p/w500/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg",
    description: "Ned Stark is torn between his family and an old friend when asked to serve at the side of King Robert Baratheon.",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    isVIP: true,
    type: "episode"
  }
];
