import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { AppProvider } from './context/AppContext'
import Nav from './components/Nav/Nav'
import Modal from './components/Modal/Modal'
import Dashboard from './pages/Dashboard/Dashboard'
import Archetypes from './pages/Archetypes/Archetypes'
import Tropes from './pages/Tropes/Tropes'
import Library from './pages/Library/Library'
import Constructor from './pages/Constructor/Constructor'
import SettingsPage from './pages/Settings/Settings'
import AddEntry from './pages/AddEntry/AddEntry'
import Characters from './pages/Characters/Characters'
import CharacterDetail from './pages/Characters/CharacterDetail'
import './global.css'

function ScrollToTop() {
  const { pathname } = useLocation()
  const page = pathname.split('/')[1] || ''
  useEffect(() => { window.scrollTo(0, 0) }, [page])
  return null
}

function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Nav />
      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/archetypes" element={<Navigate to="/archetypes/heroes" replace />} />
          <Route path="/archetypes/:tab" element={<Archetypes />} />
          <Route path="/archetypes/:tab/:id" element={<Archetypes />} />
          <Route path="/tropes" element={<Tropes />} />
          <Route path="/tropes/:id" element={<Tropes />} />
          <Route path="/library" element={<Library />} />
          <Route path="/constructor" element={<Constructor />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/characters" element={<Characters />} />
          <Route path="/characters/:id" element={<CharacterDetail />} />
          <Route path="/add" element={<AddEntry />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Modal />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AppProvider>
  )
}
