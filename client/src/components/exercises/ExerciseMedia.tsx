interface Props {
  src: string
  alt: string
  className?: string
}

/** An exercise image or animated GIF, shown on its original white background. */
export default function ExerciseMedia({ src, alt, className }: Props) {
  // The key stops the previous exercise's animation from lingering while a new one loads.
  return (
    <img
      key={src}
      className={className ? `exercise-media ${className}` : 'exercise-media'}
      src={src}
      alt={alt}
      width={180}
      height={180}
      loading="lazy"
      decoding="async"
    />
  )
}
