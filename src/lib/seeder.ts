import React, { useEffect, useState } from 'react';
import { collection, addDoc, getDocs, query, limit, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

const SAMPLE_NOVELS = [
  {
    title: "سيد الخواتم: زمالة الخاتم",
    description: "تبدأ الرحلة الأسطورية لفرودو باجنز وأصدقائه لتدمير خاتم القوة الواحد في جبال الهلاك.",
    coverImage: "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=800&auto=format&fit=crop",
    author: "ج. ر. ر. تولكين",
    genres: ["فنتازيا", "مغامرة", "ملحمي"],
    rating: 4.9,
    views: 12500,
    status: "completed"
  },
  {
    title: "ذكريات من المستقبل",
    description: "رواية خيال علمي تتحدث عن مسافر عبر الزمن يحاول إنقاذ البشرية من كارثة وشيكة.",
    coverImage: "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=800&auto=format&fit=crop",
    author: "أحمد مراد",
    genres: ["خيال علمي", "غموض"],
    rating: 4.5,
    views: 8400,
    status: "ongoing"
  },
  {
    title: "أرض زيكولا",
    description: "في أرض لا تتعامل بالنقود بل بوحدات الذكاء، يجد بطلنا نفسه في موقف لا يحسد عليه.",
    coverImage: "https://images.unsplash.com/photo-1543004218-ee141104d5f4?w=800&auto=format&fit=crop",
    author: "عمرو عبد الحميد",
    genres: ["فنتازيا", "دراما"],
    rating: 4.8,
    views: 45000,
    status: "completed"
  }
];

export async function seedInitialData() {
  try {
    // 1. Seed categories
    const categorySnapshot = await getDocs(query(collection(db, 'categories'), limit(1)));
    if (categorySnapshot.empty) {
      console.log("Seeding categories...");
      const categoriesToSeed = ["فنتازيا", "مغامرة", "ملحمي", "خيال علمي", "غموض", "دراما"];
      for (const catName of categoriesToSeed) {
        await addDoc(collection(db, 'categories'), {
          name: catName,
          createdAt: serverTimestamp()
        });
      }
      console.log("Categories seeded successfully!");
    }

    // 2. Seed novels & chapters
    const novelSnapshot = await getDocs(query(collection(db, 'novels')));
    if (novelSnapshot.empty) {
      console.log("Seeding initial novels data...");
      for (const novelData of SAMPLE_NOVELS) {
        const docRef = await addDoc(collection(db, 'novels'), {
          ...novelData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // Add 3 sample chapters for each under novels/{novelId}/chapters
        for (let i = 1; i <= 3; i++) {
          await addDoc(collection(db, `novels/${docRef.id}/chapters`), {
            novelId: docRef.id,
            title: `الفصل ${i}: بداية الرحلة`,
            content: `هذا محتوى تجريبي للفصل رقم ${i}. \n\n بدأ البطل رحلته في عالم مليء بالمخاطر والتحديات. لم يكن يعلم أن مصير العالم يعتمد عليه. \n\n في هذا الجزء من الرواية، سنتعرف على الشخصيات الرئيسية وكيف بدأت الأحداث في التطور بشكل متسارع. \n\n نأمل أن تنال الرواية إعجابكم.`,
            chapterNumber: i,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
      }
      console.log("Seeding novels and chapters complete successfully!");
    } else {
      console.log("Database already has novels. Verifying chapters...");
      // For each existing novel, check if it has chapters in its subcollection
      for (const novelDoc of novelSnapshot.docs) {
        const chaptersSnapshot = await getDocs(query(collection(db, `novels/${novelDoc.id}/chapters`), limit(1)));
        if (chaptersSnapshot.empty) {
          console.log(`Novel ${novelDoc.id} has no chapters. Seeding chapters...`);
          for (let i = 1; i <= 3; i++) {
            await addDoc(collection(db, `novels/${novelDoc.id}/chapters`), {
              novelId: novelDoc.id,
              title: `الفصل ${i}: بداية الرحلة`,
              content: `هذا محتوى تجريبي للفصل رقم ${i}. \n\n بدأ البطل رحلته في عالم مليء بالمخاطر والتحديات. لم يكن يعلم أن مصير العالم يعتمد عليه. \n\n في هذا الجزء من الرواية، سنتعرف على الشخصيات الرئيسية وكيف بدأت الأحداث في التطور بشكل متسارع. \n\n نأمل أن تنال الرواية إعجابكم.`,
              chapterNumber: i,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          }
        }
      }
      console.log("Chapters verification and seeding complete!");
    }
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}
