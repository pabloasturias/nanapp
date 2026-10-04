import urllib.request
import urllib.parse
import json

def translate(text, target_lang):
    if not text: return text
    url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl={target_lang}&dt=t&q={urllib.parse.quote(text)}"
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        response = urllib.request.urlopen(req)
        data = json.loads(response.read().decode('utf-8'))
        return "".join([part[0] for part in data[0]])
    except Exception as e:
        print(f"Error translating: {e}")
        return text

print(translate("Hola mundo", "en"))
