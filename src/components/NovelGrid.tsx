import React, { useState, useEffect } from 'react';
import { collection, query, limit, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Novel } from '../types';
import NovelCard from './NovelCard';

import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

interface NovelGridProps {
  selectedCategory?: string;
  limitCount?: number;
  sortKey?: 'createdAt' | 'rating';
}

export default function NovelGrid({ selectedCategory, limitCount, sortKey = 'createdAt' }: NovelGridProps) {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch novels
    const collectionPath = 'novels';
    const q = query(collection(db, collectionPath), limit(50));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => {
        const d = doc.data();
        const getTime = (val: any) => {
          if (!val) return null;
          if (typeof val.toDate === 'function') return val.toDate().getTime();
          const d = new Date(val);
          return isNaN(d.getTime()) ? null : d.getTime();
        };

        const creationTime = getTime(d.createdAt) || getTime(d.created_at) || getTime(d.date) || Date.now();
        const updateTime = getTime(d.updatedAt) || getTime(d.updated_at) || creationTime;
        
        return {
          id: doc.id,
          ...d,
          createdAt: new Date(creationTime),
          updatedAt: new Date(updateTime),
          rating: Number(d.rating) || 0
        };
      }) as Novel[];
      
      // Filter by category if selected
      if (selectedCategory && selectedCategory !== 'الكل') {
        data = data.filter(n => {
          const cats = (n as any).categories || n.genres || [];
          return cats.includes(selectedCategory);
        });
      }
      
      // Sort client-side
      if (sortKey === 'rating') {
        data.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      } else {
        data.sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
      }

      // Apply limit if specified
      if (limitCount) {
        data = data.slice(0, limitCount);
      }
      
      setNovels(data);
      setLoading(false);
    }, (error) => {
      setLoading(false);
      handleFirestoreError(error, OperationType.GET, collectionPath);
    });

    return () => unsubscribe();
  }, [selectedCategory, limitCount, sortKey]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="aspect-[3/4] bg-white/5 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (novels.length === 0) {
    return (
      <div className="text-center py-12 text-white/40 bg-white/5 rounded-2xl border border-dashed border-white/10">
        <p>لا توجد روايات متاحة حالياً.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
      {novels.map(novel => (
        <NovelCard key={novel.id} novel={novel} />
      ))}
    </div>
  );
}
