import { Heart } from 'lucide-react';

function MyLists() {
  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-white mb-8">My Lists</h1>

        <div className="flex flex-col items-center justify-center py-20">
          <Heart className="text-gray-600 mb-4" size={64} />
          <h2 className="text-2xl font-semibold text-gray-400 mb-2">
            Your list is empty
          </h2>
          <p className="text-gray-500">
            Add movies and TV shows to your favorites to see them here
          </p>
        </div>
      </div>
    </div>
  );
}

export default MyLists;
