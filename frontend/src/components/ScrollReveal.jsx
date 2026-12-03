import { useEffect, useRef, useState } from 'react';

export default function ScrollReveal({
  children,
  delay = 0,
  variant = 'up',
  className = '',
  style = {},
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const checkInView = () => {
      const rect = node.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 100) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (checkInView()) return;

    let observer = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setVisible(true);
            observer.disconnect();
          }
        },
        { threshold: 0, rootMargin: '120px 0px 120px 0px' }
      );
      observer.observe(node);
    }

    const onScroll = () => {
      if (checkInView()) {
        window.removeEventListener('scroll', onScroll);
        if (observer) observer.disconnect();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    const failsafe = setTimeout(() => setVisible(true), 1200);

    return () => {
      clearTimeout(failsafe);
      window.removeEventListener('scroll', onScroll);
      if (observer) observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`apple-reveal apple-reveal-${variant} ${visible ? 'is-in' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms`, ...style }}
    >
      {children}
    </div>
  );
}