import { useEffect } from 'react';

export function useDocumentTitle(title: string, suffix: string = 'Novella') {
  useEffect(() => {
    document.title = `${suffix} | ${title}`;
  }, [title, suffix]);
}
