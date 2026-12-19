import { createFileRoute } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  RectangleGroupIcon,
} from '@heroicons/react/24/outline'
import { useState } from 'react'
import { ThemeToggle } from '../components/theme-toggle'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function OperationsIllustration() {
  return (
    <svg
      className="login-illustration"
      viewBox="0 0 480 240"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="tile"
          x1="100"
          y1="28"
          x2="352"
          y2="210"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#a99bff" stopOpacity=".95" />
          <stop offset="1" stopColor="#6755d1" stopOpacity=".55" />
        </linearGradient>
        <linearGradient
          id="tileFront"
          x1="145"
          y1="85"
          x2="330"
          y2="220"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#b9adff" />
          <stop offset="1" stopColor="#7463db" />
        </linearGradient>
      </defs>
      <g stroke="#b7aaff" strokeOpacity=".16">
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={`M ${i * 48} 0 V240`} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={`M0 ${i * 48} H480`} />
        ))}
      </g>
      <g stroke="#c8beff" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M108 87 242 25 371 84 238 149Z" fill="#5144a6" />
        <path d="m108 87 130 62v16l-130-62Z" fill="#3d3389" />
        <path d="m238 149 133-65v17l-133 64Z" fill="#493b9b" />
        <path d="M108 112 242 50 371 109 238 174Z" fill="url(#tile)" />
        <path d="m108 112 130 62v16l-130-62Z" fill="#5345a8" />
        <path d="m238 174 133-65v16l-133 65Z" fill="#6656c0" />
        <path d="M108 137 242 75 371 134 238 199Z" fill="url(#tileFront)" />
        <path d="m108 137 130 62v16l-130-62Z" fill="#6756bd" />
        <path d="m238 199 133-65v16l-133 65Z" fill="#806ee5" />
      </g>
      <g stroke="#382d80" strokeWidth="3" strokeLinecap="round" opacity=".75">
        <path d="m181 132 56-26 57 27-56 27Z" />
        <path d="m196 139 54-26m-39 33 54-26m-39 33 54-26" />
      </g>
      <g fill="#c7bcff">
        <circle cx="65" cy="76" r="3" />
        <circle cx="408" cy="57" r="3" />
        <circle cx="399" cy="180" r="3" />
      </g>
    </svg>
  )
}

function LoginPage() {
  const [previewNotice, setPreviewNotice] = useState(false)
  return (
    <main className="login-page">
      <section className="login-story" aria-label="JNT Console">
        <div className="login-brand">
          <span>
            <RectangleGroupIcon />
          </span>
          <strong>JNT Console</strong>
        </div>
        <div className="login-story-content">
          <div className="login-story-label">
            <i /> Operations workspace
          </div>
          <h1>
            Operations,
            <br />
            in focus.
          </h1>
          <p>A shared workspace for scanner inventory and daily operations.</p>
          <OperationsIllustration />
        </div>
        <div className="login-story-footer">
          JNT Console <span>Operations workspace</span>
        </div>
      </section>
      <section className="login-main">
        <div className="login-top">
          <ThemeToggle />
        </div>
        <div className="login-form-wrap">
          <div className="login-mobile-brand login-brand">
            <span>
              <RectangleGroupIcon />
            </span>
            <strong>JNT Console</strong>
          </div>
          <div className="login-eyebrow">Workspace access</div>
          <h2>Welcome back</h2>
          <p className="login-intro">
            Enter your details to continue to the console.
          </p>
          <form
            className="login-form"
            onSubmit={(event) => {
              event.preventDefault()
              setPreviewNotice(true)
            }}
          >
            <label>
              Username
              <input
                placeholder="Enter your username"
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </label>
            <button type="submit">
              Sign in <ArrowRightIcon />
            </button>
            {previewNotice && (
              <p className="login-notice" role="status">
                This is a visual preview. Sign-in is not connected.
              </p>
            )}
          </form>
        </div>
        <div className="login-main-footer">
          <strong>Crafted by Umar</strong>
          <span>Software Engineer | Tech Enthusiast</span>
        </div>
      </section>
    </main>
  )
}
