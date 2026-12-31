import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from '../components/layout/Layout'
import PushBridge from '../components/PushBridge'
import RequireAuth, { GuestOnly } from '../components/RequireAuth'
import { AuthProvider } from '../context/AuthContext'
import Analytics from '../pages/Analytics'
import ChallengeCreate from '../pages/ChallengeCreate'
import Challenges from '../pages/Challenges'
import ChallengeView from '../pages/ChallengeView'
import Exercises from '../pages/Exercises'
import JoinChallenge from '../pages/JoinChallenge'
import Login from '../pages/Login'
import NotFound from '../pages/NotFound'
import Onboarding from '../pages/Onboarding'
import Profile from '../pages/Profile'
import ProgramEditor from '../pages/ProgramEditor'
import ProgramView from '../pages/ProgramView'
import Register from '../pages/Register'
import Training from '../pages/Training'
import WorkoutMode from '../pages/WorkoutMode'

export default function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PushBridge />
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
          </Route>

          {/* invite links work signed in or out */}
          <Route path="join/:code" element={<JoinChallenge />} />

          <Route element={<RequireAuth />}>
            <Route path="onboarding" element={<Onboarding />} />
            {/* full screen, no tab bar */}
            <Route path="workout" element={<WorkoutMode />} />
            <Route element={<Layout />}>
              <Route index element={<Training />} />
              <Route path="exercises" element={<Exercises />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="programs" element={<Navigate to="/" replace />} />
              <Route path="programs/new" element={<ProgramEditor />} />
              <Route path="programs/:id" element={<ProgramView />} />
              <Route path="programs/:id/edit" element={<ProgramEditor />} />
              <Route path="challenges" element={<Challenges />} />
              <Route path="challenges/new" element={<ChallengeCreate />} />
              <Route path="challenges/:id" element={<ChallengeView />} />
              <Route path="profile" element={<Profile />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
