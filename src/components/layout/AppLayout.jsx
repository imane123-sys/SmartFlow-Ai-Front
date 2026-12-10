import React from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import NotificationToast from '../notifications/NotificationToast'

export const AppLayout = () => {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content-wrapper">
        <Topbar />
        <main className="content-body">
          <Outlet />
        </main>
      </div>
      <NotificationToast />
    </div>
  )
}

export default AppLayout
