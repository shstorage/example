# import uvicorn
# from config import config

# def main():
#     uvicorn.run(app="app:app", host="0.0.0.0", port=config.PORT, reload=True)


# if __name__ == "__main__":
#     main()

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI()

# static 폴더 안에 index.html, style.css, script.js 넣을 거라고 가정
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
async def root():
    # 프로젝트 구조: C:\working\example\static\index.html
    return FileResponse("static/index.html")
