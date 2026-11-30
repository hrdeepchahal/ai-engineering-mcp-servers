// Use this variant ONLY when the project does not use Tailwind (or the user declined it).
// Save as __Name__.tsx alongside __Name__.module.scss (never .module.css).
import styles from './__Name__.module.scss';

export interface I__Name__Props {
  className?: string;
}

export default function __Name__({ className }: I__Name__Props) {
  return <div className={[styles.container, className].filter(Boolean).join(' ')}>__Name__</div>;
}
