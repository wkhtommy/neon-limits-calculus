# Neon Limits: calculus after dark

A practice site for derivatives and antiderivatives. It has a neon-sunset look and runs **completely offline**.

- **Two modes:** Derivatives and Antiderivatives
- **Four levels each, 100 questions per level** (800 total)
- **Five multiple-choice answers.** The wrong answers are common student mistakes (sign errors, a missing chain-rule factor, the power rule used where it doesn't apply, and so on).
- **Three tries per question.** Right or wrong, the student then sees the correct answer and a worked solution.
- **Score tracking:** points per round (3 / 2 / 1 for a correct answer on try 1 / 2 / 3). Personal bests are saved on the device.
- Rounds of 10, 20, 50 or all 100 questions, shuffled every time
- Works on phones and computers. Keys **1–5** pick an answer and **Enter** goes to the next question.

| Level | Derivatives | Antiderivatives |
|---|---|---|
| 1 | Power rule, constants, sums, roots | Power rule, constants, sums, roots |
| 2 | Product & quotient rules, trig, eˣ, ln x | Basic trig, eˣ, 1/x, trig identities |
| 3 | Chain rule | u-substitution |
| 4 | Inverse trig, logarithmic & implicit differentiation | Integration by parts, partial fractions, trig integrals |

## Run it offline

1. Download the project (on GitHub: **Code → Download ZIP**) and unzip it.
2. Double-click **`index.html`**.

You don't need internet, an install, or a server. The site is plain HTML, CSS and JavaScript, and every graphic is drawn with CSS/SVG. It uses no web fonts and no CDN links.

## Files

| File | What it is |
|---|---|
| `index.html` | The page, including the background artwork (inline SVG) |
| `styles.css` | All styling |
| `app.js` | Quiz logic: modes, levels, tries, scoring, saved progress |
| `problems.js` | The 800-question bank, organized by mode and level |
| `tests.js` / `tests.html` | Answer-key tests |

### How the question bank works

`problems.js` builds every question from a template, using a **fixed random seed**. That means the same 800 questions come out every time, on every computer. Each expression is stored as a small expression tree, so the exact formula shown on screen is also the one that gets evaluated numerically. That lets the bank check itself:

- A **derivative** answer must match a numerical derivative of f(x) at several points.
- An **antiderivative** answer is differentiated numerically and must match the integrand.
- An **implicit** answer must match −Gₓ/G_y.
- **Every wrong choice** must actually be wrong: not equal to the right answer, and not equal to another choice.

## Run the tests

In a terminal (needs [Node.js](https://nodejs.org)):

```
node tests.js
```

Or just open **`tests.html`** in a browser. Expected result: `ALL PASSED: 6408 checks on 800 questions`.

## Publish on GitHub Pages

1. Create a new **public** repository on GitHub, for example `calculus-practice`.
2. Upload the files, either:
   - **In the browser:** on the new repo page, click **uploading an existing file**, drag in `index.html`, `styles.css`, `app.js`, `problems.js`, `tests.js`, `tests.html` and `README.md`, then click **Commit changes**; or
   - **With Git:** follow the commands in the section below.
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to *Deploy from a branch*. Choose branch **main**, folder **/ (root)**, then click **Save**.
5. After a minute or two the site is live at `https://<your-username>.github.io/calculus-practice/`.

### With Git (command line)

```
git init
git add .
git commit -m "Neon Limits calculus practice site"
git branch -M main
git remote add origin https://github.com/<your-username>/calculus-practice.git
git push -u origin main
```

## Credits

All artwork, names and wording are original. Nothing is taken from any existing game.
