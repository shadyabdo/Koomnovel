import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const Comments = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const disqusShortname = 'https-komnevel-vercel-app';
    const pageUrl = window.location.href;
    const pageIdentifier = window.location.pathname;

    // Create global Disqus config function
    (window as any).disqus_config = function () {
      this.page.url = pageUrl;
      this.page.identifier = pageIdentifier;
      this.page.title = document.title;
      this.language = 'ar';
    };

    const loadDisqus = () => {
      // Ensure the disqus_thread element exists before proceeding
      if (!document.getElementById('disqus_thread')) return;

      if (typeof (window as any).DISQUS !== 'undefined') {
        try {
          (window as any).DISQUS.reset({
            reload: true,
            config: function () {
              this.page.identifier = pageIdentifier;
              this.page.url = pageUrl;
              this.page.title = document.title;
              this.language = 'ar';
            }
          });
        } catch (err) {
          console.warn("Disqus reset failed, attempting hard re-inject...", err);
          reInjectScript();
        }
      } else {
        reInjectScript();
      }
    };

    const reInjectScript = () => {
      const d = document, s = d.createElement('script');
      s.src = `https://${disqusShortname}.disqus.com/embed.js`;
      s.setAttribute('data-timestamp', String(+new Date()));
      (d.head || d.body).appendChild(s);
    };

    // Load with a slight timeout to ensure the container is mounted in the DOM
    const timer = setTimeout(loadDisqus, 200);

    return () => clearTimeout(timer);
  }, [pathname]);

  return (
    <div className="mt-20 pt-16 border-t border-white/5" dir="rtl">
      <div className="mb-10 text-right">
        <h3 className="text-2xl md:text-3xl font-black tracking-tight text-white mb-2">التعليقات</h3>
        <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.3em]">شاركنا رأيك حول هذا الرواية والفصول</p>
      </div>

      {/* Styled directly using hex colors to bypass Tailwind v4 oklab color parser crash inside Disqus script */}
      <div 
        id="disqus_thread" 
        style={{ 
          color: '#e2e8f0', 
          backgroundColor: '#212121',
          padding: '1.5rem',
          borderRadius: '2rem',
          border: '1px solid rgba(255,255,255,0.05)',
          minHeight: '200px'
        }}
        className="disqus-container shadow-2xl"
      ></div>
      
      <noscript>
        Please enable JavaScript to view the <a href="https://disqus.com/?ref_noscript">comments powered by Disqus.</a>
      </noscript>
    </div>
  );
};

export default Comments;
