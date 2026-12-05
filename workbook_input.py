"""Read an uploaded XLSX workbook within the Streamlit server's memory budget."""

from zipfile import BadZipFile, ZipFile

from defusedxml.common import DefusedXmlException
import pandas as pd


MAX_WORKBOOK_BYTES = 200 * 1024 * 1024
MAX_WORKBOOK_PARTS = 10_000


def read_uploaded_workbook(upload):
    try:
        with ZipFile(upload) as archive:
            parts = archive.infolist()
            if len(parts) > MAX_WORKBOOK_PARTS:
                raise ValueError("Workbook contains too many parts (maximum 10,000).")
            if sum(part.file_size for part in parts) > MAX_WORKBOOK_BYTES:
                raise ValueError("Workbook exceeds the 200 MiB expanded-size limit.")
        upload.seek(0)
        return pd.read_excel(upload, engine="openpyxl")
    except (BadZipFile, DefusedXmlException) as exc:
        raise ValueError("The file is damaged or contains unsupported XML.") from exc
