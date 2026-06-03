import { NavLink } from 'react-router-dom'
import styles from './Nav.module.css'

export default function Nav() {
  return (
    <nav className={styles.nav}>
      <div className={styles.navInner}>
        <NavLink to="/" className={styles.navLogo}>Romance Analytics</NavLink>
        <div className={styles.navLinks}>
          <NavLink to="/" end className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
            Дашборд
          </NavLink>
          <NavLink to="/archetypes" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
            Архетипи
          </NavLink>
          <NavLink to="/tropes" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
            Тропи
          </NavLink>
          <NavLink to="/library" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
            Бібліотека
          </NavLink>
          <NavLink to="/characters" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
            Персонажі
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
            Сеттінг
          </NavLink>
          <NavLink to="/constructor" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
            Конструктор
          </NavLink>
          <NavLink to="/add" className={({ isActive }) => `${styles.navLink} ${styles.navAdd} ${isActive ? styles.active : ''}`}>
            + Додати
          </NavLink>
        </div>
      </div>
    </nav>
  )
}
