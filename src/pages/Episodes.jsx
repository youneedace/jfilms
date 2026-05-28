import MovieCard from '../components/MovieCard';
import { episodes } from '../data/mockData';
import { Filter } from 'lucide-react';

function Episodes() {
  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-white">TV Episodes</h1>
          <button className="flex items-center space-x-2 bg-darkGray hover:bg-gray-800 text-white px-4 py-2 rounded-md transition">
            <Filter size={20} />
            <span>Filter</span>
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {episodes.map((episode) => (
            <MovieCard key={episode.id} movie={episode} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default Episodes;
