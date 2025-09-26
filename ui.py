import customtkinter as ctk

# CustomTkinter 설정
ctk.set_appearance_mode("Dark")
ctk.set_default_color_theme("blue")

# 메인 윈도우 생성
root = ctk.CTk()
root.geometry("600x800")
root.title("CustomTkinter 위젯 grid() 예제")

# =================================================================
# 1. grid 설정: 윈도우의 행/열 확장 설정
# =================================================================
# TabView가 들어갈 0열과 11행이 윈도우 크기에 따라 확장되도록 설정합니다.
root.grid_columnconfigure(0, weight=1)
root.grid_rowconfigure(11, weight=1)

# Switch 위젯 (모드 토글)
def toggle_mode():
    if ctk.get_appearance_mode() == "Dark":
        ctk.set_appearance_mode("Light")
    else:
        ctk.set_appearance_mode("Dark")

# 'grid' 배치: 0행 0열에 배치하고, 앵커를 'se' (남동쪽)로 지정하여 오른쪽 아래에 붙입니다.
# padx와 pady를 사용하여 여백을 줍니다.
mode_toggle = ctk.CTkSwitch(root, text="모드 변경", command=toggle_mode)
mode_toggle.grid(row=0, column=0, padx=10, pady=10, sticky="se")

# =================================================================
# 2. 위젯 배치 (주요 위젯들은 모두 0열에 배치)
# =================================================================

# Entry 위젯: 1행 0열
entry = ctk.CTkEntry(root, placeholder_text="이름을 입력하세요")
# sticky="ew"는 위젯이 열 너비에 맞게 좌우로 확장되도록 합니다.
entry.grid(row=1, column=0, padx=20, pady=10, sticky="ew")

# Slider 라벨 위젯: 2행 0열
label = ctk.CTkLabel(root, text="슬라이더 값: ")
label.grid(row=2, column=0, padx=20, pady=(10, 5), sticky="w") # 왼쪽 정렬

def slider_event(value):
    label.configure(text=f"슬라이더 값: {int(value)}")

# Slider 위젯: 3행 0열
slider = ctk.CTkSlider(root, from_=0, to=100, command=slider_event)
slider.grid(row=3, column=0, padx=20, pady=(0, 10), sticky="ew")

# CheckBox 위젯: 4행 0열
checkbox = ctk.CTkCheckBox(root, text="동의합니다")
checkbox.grid(row=4, column=0, padx=20, pady=10, sticky="w")

# RadioButton 위젯 (같은 열에 나란히 배치)
radio_var = ctk.StringVar(value="옵션1")
# RadioButton1: 5행 0열, 왼쪽 정렬
radiobutton1 = ctk.CTkRadioButton(root, text="옵션 1", variable=radio_var, value="옵션1")
radiobutton1.grid(row=5, column=0, padx=(20, 10), pady=5, sticky="w")
# RadioButton2: 6행 0열, 왼쪽 정렬
radiobutton2 = ctk.CTkRadioButton(root, text="옵션 2", variable=radio_var, value="옵션2")
radiobutton2.grid(row=6, column=0, padx=(20, 10), pady=5, sticky="w")

# ComboBox 위젯: 7행 0열
combobox = ctk.CTkComboBox(root, values=["선택 1", "선택 2", "선택 3"])
combobox.grid(row=7, column=0, padx=20, pady=10, sticky="ew")

# ProgressBar 위젯: 8행 0열
progressbar = ctk.CTkProgressBar(root)
progressbar.grid(row=8, column=0, padx=20, pady=10, sticky="ew")
progressbar.set(0.5)

# =================================================================
# 3. TabView 위젯 (여러 위젯을 담는 컨테이너)
# =================================================================
# TabView는 10행 0열에 배치하고 좌우로 확장합니다.
tabview = ctk.CTkTabview(root)
tabview.grid(row=10, column=0, padx=20, pady=10, sticky="ew")

# 탭 추가 및 내용 배치 (탭 내부에서는 pack()을 사용해도 무방합니다)
tab1 = tabview.add("탭 1")
tab2 = tabview.add("탭 2")

# 각 탭에 내용 추가 (탭 내부 레이아웃은 다시 설정해야 합니다)
ctk.CTkLabel(tab1, text="탭 1의 내용입니다").pack(padx=10, pady=10)
ctk.CTkLabel(tab2, text="탭 2의 내용입니다").pack(padx=10, pady=10) 

# =================================================================
# 4. ScrollableFrame 위젯 (여러 위젯을 담는 컨테이너)
# =================================================================
# ScrollableFrame은 11행 0열에 배치하고, sticky="nsew"를 주어 윈도우 크기에 따라 4방향으로 모두 확장되게 합니다.
scrollable_frame = ctk.CTkScrollableFrame(root, width=300, height=150, label_text="스크롤 가능한 목록")
scrollable_frame.grid(row=11, column=0, padx=20, pady=10, sticky="nsew")

# ScrollableFrame 내부의 위젯 배치
# 프레임 내부에서는 grid를 사용할 수도 있지만, 원본과 같이 pack()으로 간단히 배치합니다.
# 내부 위젯 배치를 위해 scrollable_frame 내부의 column 확장 설정 (선택 사항)
scrollable_frame.grid_columnconfigure(0, weight=1)

for i in range(10):
    # ScrollableFrame 내부의 Label은 모두 0열에 배치하고 좌우로 확장합니다.
    ctk.CTkLabel(scrollable_frame, text=f"항목 {i+1}").grid(row=i, column=0, sticky="ew", padx=10)

# 실행
root.mainloop()