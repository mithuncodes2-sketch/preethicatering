import re

def get_ids(path):
    with open(path, encoding='utf-8') as f: c = f.read()
    return set(re.findall(r'\bid=[\'"](\S+?)[\'"]', c))

def get_refs(path):
    with open(path, encoding='utf-8') as f: c = f.read()
    return set(re.findall(r'getElementById\([\'"](\S+?)[\'"]\)', c))

base = r'c:\Users\MITHUN\OneDrive\Desktop\preethicaters\\'
html_ids = get_ids(base+'index.html')
app_refs = get_refs(base+'app.js')
print('app.js missing:', app_refs - html_ids)

adm_ids = get_ids(base+'admin.html')
adm_refs = get_refs(base+'admin.js')
print('admin.js missing:', adm_refs - adm_ids)
