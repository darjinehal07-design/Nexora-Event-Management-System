from rest_framework.pagination import PageNumberPagination


class StandardPagination(PageNumberPagination):
    """Page-number pagination; the client may ask for ?page_size=N (max 100)."""
    page_size = 9
    page_size_query_param = "page_size"
    max_page_size = 100
