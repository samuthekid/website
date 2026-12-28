#!/bin/zsh
# Lighthouse on phone, tablet and desktop. Lists each page that has less than 100 in a category.
# All pages take a long time. Some pages: npm run test:lighthouse -- /shan-shui/
# The live site: BASE=https://samuapps.dev npm run test:lighthouse -- /shan-shui/
cd "${0:h}/.." || exit 1
export BASE=${BASE:-http://localhost:4321} OUT=$(mktemp -d)
one() {
  case $1 in
    phone) o=(--form-factor=mobile) ;;
    tablet) o=(--form-factor=mobile --screenEmulation.mobile --screenEmulation.width=820 --screenEmulation.height=1180 --screenEmulation.deviceScaleFactor=2) ;;
    desktop) o=(--preset=desktop) ;;
  esac
  f=$OUT/$1${2//\//_}.json
  npx --yes lighthouse@13.9.1 "$BASE$2" $o --quiet --chrome-flags="--headless=new --lang=en-US" --output=json --output-path=$f 2>/dev/null
  node -e '
    const [file, name] = process.argv.slice(1);
    let d; try { d = JSON.parse(require("fs").readFileSync(file)); } catch { console.log("FAIL", name, "no report"); process.exit(); }
    const s = Object.values(d.categories).map((c) => [c.title, Math.round(c.score * 100)]);
    const why = Object.values(d.categories).flatMap((c) => c.auditRefs).filter((r) => r.weight && d.audits[r.id].score !== null && d.audits[r.id].score < 0.9).map((r) => r.id);
    console.log(s.every((x) => x[1] === 100) ? "ok  " : "FAIL", name, s.map((x) => x.join(" ")).join(", "), ...why);' $f "$1 $2"
}
if [[ $1 = one ]]; then one $2 $3; exit; fi
pages=($(sed -n 's|.*<loc>https://samuapps.dev\(.*\)</loc>.*|\1|p' dist/sitemap.xml | grep -E -- "${1:-/}"))
for d in phone tablet desktop; do for p in $pages; do echo $d $p; done; done | xargs -P 4 -L 1 zsh tests/lighthouse.sh one | tee $OUT/all.txt
# A busy Mac can cost a point in Performance: those pages run again, up to 2 times, one at a time.
for try in 1 2; do
  grep '^FAIL' $OUT/all.txt | grep -v 'Performance 100,' | awk '{print $2, $3}' > $OUT/again.txt
  [[ -s $OUT/again.txt ]] || break
  echo "Again, one at a time:"
  sed -i '' '/^FAIL/{/Performance 100,/!d;}' $OUT/all.txt
  xargs -L 1 zsh tests/lighthouse.sh one < $OUT/again.txt | tee -a $OUT/all.txt
done
n=$(grep -c '^ok' $OUT/all.txt)
echo "$n of $(( ${#pages} * 3 )) have 100 in everything. Reports: $OUT"
[[ $n -gt 0 && $n -eq $(( ${#pages} * 3 )) ]]
