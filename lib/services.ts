export type Service = {
  name: string
  logo: string
  homeUrl: string
  searchUrl: string
  size?: number
  x?: number
  y?: number
  gap?: number
}

export const services: Service[] = [
  {
    name: "Google",
    logo: "/logos/google.ico",
    homeUrl: "https://www.google.com",
    searchUrl: "https://www.google.com/search?q=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
  {
    name: "DuckDuckGo",
    logo: "/logos/duckduckgo.ico",
    homeUrl: "https://duckduckgo.com",
    searchUrl: "https://duckduckgo.com/?q=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
  {
    name: "Bing",
    logo: "/logos/bing.ico",
    homeUrl: "https://www.bing.com",
    searchUrl: "https://www.bing.com/search?q=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
  {
    name: "Yahoo",
    logo: "/logos/yahoo.ico",
    homeUrl: "https://www.yahoo.com",
    searchUrl: "https://search.yahoo.com/search?p=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
  {
    name: "Brave",
    logo: "/logos/brave.ico",
    homeUrl: "https://search.brave.com",
    searchUrl: "https://search.brave.com/search?q=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
  {
    name: "Ecosia",
    logo: "/logos/ecosia.ico",
    homeUrl: "https://www.ecosia.org",
    searchUrl: "https://www.ecosia.org/search?q=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
  {
    name: "Startpage",
    logo: "/logos/startpage.ico",
    homeUrl: "https://www.startpage.com",
    searchUrl: "https://www.startpage.com/sp/search?query=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
  {
    name: "MSN",
    logo: "/logos/msn.ico",
    homeUrl: "https://www.msn.com",
    searchUrl: "https://www.msn.com/en-us/search?q=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
  {
    name: "Yandex",
    logo: "/logos/yandex.ico",
    homeUrl: "https://yandex.com",
    searchUrl: "https://yandex.com/search/?text=",
    size: 0.85,
    x: 0,
    y: 0,
    gap: 0.25,
  },
]
