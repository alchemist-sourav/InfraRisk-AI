def credit_rating(dscr):

    if dscr >= 2:
        return "AAA"

    elif dscr >= 1.75:
        return "AA"

    elif dscr >= 1.50:
        return "A"

    elif dscr >= 1.25:
        return "BBB"

    elif dscr >= 1.10:
        return "BB"

    elif dscr >= 1:
        return "B"

    return "CCC"
    