import pyautogui
import time

# print(pyautogui.size())

# time.sleep(2)
# print(pyautogui.position())


# # pyautogui.moveTo(100, 200) # x 100, y 200 위치로 바로 이동
# pyautogui.moveTo(100, 200, 2) # x 100, y 200 위치로 2초동안 이동

# pyautogui.write('hello world!') # 괄호 안의 문자를 타이핑 합니다.
# pyautogui.write('hello world!', interval=0.25) # 각 문자를 0.25마다 타이핑합니다.

# import pyautogui 
# import pyperclip

# pyperclip.copy("안녕하세요") # 클립보드에 텍스트를 복사합니다. 

# pyautogui.hotkey('ctrl', 'v') # 붙여넣기 (hotkey 설명은 아래에 있습니다.)

import pyautogui as pg

a = pg.alert(text='내용입니다', title='제목입니다', button='OK')
print(a)
