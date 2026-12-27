# MFC Balloons & Party Needs

Website for a balloon and party rental business in Tacloban City, Philippines.

## The three versions

| Version | Branch | What it is |
|---|---|---|
| Original design | [`feat/static-site`](https://github.com/MoresVance/mfc-app/tree/feat/static-site) | Simple website, no database |
| Redesign | [`redesign/showcase`](https://github.com/MoresVance/mfc-app/tree/redesign/showcase) | Same business, new look, no database |
| Older app | [`main`](https://github.com/MoresVance/mfc-app/tree/main) | Laravel app with accounts and bookings |

The first two are the ones being worked on. Their website is in the `showcase` folder. The other folders belong to the older app.

## Run the two websites on your computer

**1. Install once:** [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org) (choose LTS).
On Windows, use **Command Prompt** for the steps below. PowerShell sometimes blocks `npx`.

**2. Download both versions** into two folders:

```
git clone -b feat/static-site https://github.com/MoresVance/mfc-app.git mfc-original
git clone -b redesign/showcase https://github.com/MoresVance/mfc-app.git mfc-redesign
```

**3. Run the original design:**

```
cd mfc-original
npx --yes serve showcase -l 8020
```

Open http://localhost:8020

**4. Run the redesign** in a second window, starting from the folder you used in step 2:

```
cd mfc-redesign
npx --yes serve showcase -l 8021
```

Open http://localhost:8021

Keep both windows open while you work. Press **Ctrl + C** to stop.
Do not open `index.html` by double-clicking it: the styles and pictures will not load.

## Save your work to GitHub

You need to be invited to this repository first. Then, inside the folder you changed:

```
git pull
git add showcase
git commit -m "Say what changed"
git push
```

- Run `git pull` before you start working too, so you have the newest version.
- After changing a style or script file, raise the `?v=` number on **all** those links in `showcase/index.html` (for example `?v=5` to `?v=6`). Otherwise visitors may still see the old version.
- Never commit passwords, keys or `.env` files. This repository is public.

## The older app

It needs PHP 8.3 or newer, Composer, Node.js and a PostgreSQL database. Settings go in a `.env` file: copy `.env.example` and fill it in. You do not need any of this for the two websites above.
