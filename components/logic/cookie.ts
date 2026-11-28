'use client'
import { useState, useEffect } from "react"
import Cookies from 'universal-cookie'

var domLoaded: boolean = false

  type dmIndicator = {
    num: number
  }

const Index = () => {
  useEffect(() => {
    domLoaded = true;
  }, []);
}

export function setCookie(name: string, value: string | string[] | boolean | number): void {
  console.log("setting cookie")
  const cookieEnabled = navigator.cookieEnabled
  if (!cookieEnabled) return
  const cookies = new Cookies()
  cookies.set(name, value)
}

export function getCookie(name: string): string | string[] | number | dmIndicator {
  console.log("getting cookie")
  const cookieEnabled = navigator.cookieEnabled
  if (!cookieEnabled) return ""
  const cookies = new Cookies()
  return cookies.get(name)
}
